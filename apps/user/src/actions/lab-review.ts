'use server';

import { z } from 'zod';
import { guestRequest } from '@/lib/patient-guest';
import { patientRequest } from '@/lib/patient-api';
import { hasRenderableReviewContent } from '@/lib/flo/interpretation';
import type { AiReviewResult } from '@/lib/flo/review-types';
import type { UploadMode } from '@/lib/lab-upload';

type Result<T> = { ok: true; data: T } | { ok: false; status: number; message: string };
type Interpretation = {
  status?: string;
  summary?: string | null;
  value_breakdown?: AiReviewResult['valueBreakdown'];
  markers_within_range?: number | null;
  markers_needing_attention?: number | null;
};
type CaseSnapshot = {
  case: { status: string };
  interpretation?: Interpretation | null;
  lab_results?: { id: string; ocr_status: string }[];
};
const idSchema = z.string().uuid();

async function request<T>(
  mode: UploadMode,
  path: `/api/v1/${string}`,
  init?: RequestInit,
): Promise<Result<T>> {
  if (mode === 'guest') return guestRequest<T>(path, init);
  if (mode === 'patient') return patientRequest<T>(path, init);
  return { ok: false, status: 400, message: 'Invalid upload session.' };
}

function reviewStatus(interpretation?: Interpretation | null, caseStatus?: string) {
  if (caseStatus === 'failed' || interpretation?.status === 'failed') return 'failed' as const;
  if (!interpretation)
    return caseStatus === 'pending' ? ('pending' as const) : ('processing' as const);
  const review: AiReviewResult = {
    status:
      interpretation.status === 'completed' || interpretation.status === 'complete'
        ? 'complete'
        : 'processing',
    summary: interpretation.summary ?? undefined,
    valueBreakdown: interpretation.value_breakdown,
    markersWithinRange: interpretation.markers_within_range ?? undefined,
    markersNeedingAttention: interpretation.markers_needing_attention ?? undefined,
  };
  // A completed status without review content must not open an empty conversation.
  return hasRenderableReviewContent(review) ? ('complete' as const) : ('processing' as const);
}

export async function loadLabReview(caseId: string, mode: UploadMode) {
  if (!idSchema.safeParse(caseId).success)
    return { ok: false as const, status: 400, message: 'We could not find this lab report.' };
  const latest = await request<Interpretation | null>(
    mode,
    `/api/v1/cases/${caseId}/interpretations/latest`,
  );
  if (latest.ok && latest.data && latest.data.status !== 'failed')
    return { ok: true as const, data: { status: reviewStatus(latest.data) } };
  if (!latest.ok && latest.status !== 404) return latest;
  const full = await request<CaseSnapshot>(mode, `/api/v1/cases/${caseId}/full`);
  if (!full.ok) return full;
  const retryPending =
    ['pending', 'processing'].includes(full.data.case.status) ||
    full.data.lab_results?.some((lab) => ['pending', 'processing'].includes(lab.ocr_status));
  if (latest.ok && latest.data?.status === 'failed' && retryPending)
    return { ok: true as const, data: { status: 'processing' as const } };
  return {
    ok: true as const,
    data: {
      status: reviewStatus(
        full.data.interpretation ?? (latest.ok ? latest.data : null),
        full.data.case.status,
      ),
    },
  };
}

export async function retryLabReview(caseId: string, mode: UploadMode): Promise<Result<null>> {
  if (!idSchema.safeParse(caseId).success)
    return { ok: false, status: 400, message: 'We could not find this lab report.' };
  const full = await request<CaseSnapshot>(mode, `/api/v1/cases/${caseId}/full`);
  if (!full.ok) return full;
  const lab =
    full.data.lab_results?.find((item) => item.ocr_status === 'failed') ??
    full.data.lab_results?.[0];
  if (!lab || !idSchema.safeParse(lab.id).success)
    return {
      ok: false,
      status: 404,
      message: 'Please upload a clearer image or a PDF of your lab result.',
    };
  const result = await request<unknown>(
    mode,
    `/api/v1/cases/${caseId}/lab-results/${lab.id}/retry`,
    { method: 'POST' },
  );
  return result.ok ? { ok: true, data: null } : result;
}
