'use server';

import { z } from 'zod';
import { guestRequest, getGuestId } from '@/lib/patient-guest';
import { patientRequest } from '@/lib/patient-api';
import { getChatTokenAction, restoreSession } from './patient-session';
import type { AiReviewResult } from '@/lib/flo/review-types';
import type { ChatResponse } from '@/lib/flo/chat-types';
import { mapChatMessage } from '@/lib/flo/messages';

export type ChatMode = 'guest' | 'patient';
type Result<T> = { ok: true; data: T } | { ok: false; status: number; message: string };
const caseSchema = z.string().uuid();

async function request<T>(
  mode: ChatMode,
  path: `/api/v1/${string}`,
  init?: RequestInit,
): Promise<Result<T>> {
  if (mode === 'guest') return guestRequest<T>(path, init);
  if (mode === 'patient') return patientRequest<T>(path, init);
  return { ok: false, status: 400, message: 'Invalid chat session.' };
}

type ReviewResponse = {
  id?: string;
  status: AiReviewResult['status'];
  summary?: string | null;
  generated_at?: string;
  medical_case_id?: string;
  value_breakdown?: AiReviewResult['valueBreakdown'];
  suggested_questions?: string[];
  risk_level?: AiReviewResult['riskLevel'];
  confidence?: AiReviewResult['confidence'];
  markers_within_range?: number;
  markers_needing_attention?: number;
};
type Snapshot = {
  case: { title: string | null; status: string };
  interpretation: ReviewResponse | null;
  chats: ChatResponse[];
};

function mapReview(review: ReviewResponse): AiReviewResult {
  return {
    id: review.id,
    status: review.status === 'completed' ? 'complete' : review.status,
    summary: review.summary ?? undefined,
    generatedAt: review.generated_at,
    medicalCaseId: review.medical_case_id,
    valueBreakdown: review.value_breakdown,
    suggestedQuestions: review.suggested_questions,
    riskLevel: review.risk_level,
    confidence: review.confidence,
    markersWithinRange: review.markers_within_range,
    markersNeedingAttention: review.markers_needing_attention,
  };
}

export async function loadFloChat(caseId: string, mode: ChatMode) {
  if (!caseSchema.safeParse(caseId).success)
    return {
      ok: false as const,
      status: 400,
      message: 'We could not find the case for this chat.',
    };
  const path = `/api/v1/cases/${caseId}` as const;
  const detail = await request<Snapshot>(mode, `${path}/full`);
  if (!detail.ok) return detail;
  const [chat, history, latest] = await Promise.all([
    request<ChatResponse[]>(mode, `${path}/chat?offset=0&limit=50`),
    request<
      | ReviewResponse[]
      | { interpretations?: ReviewResponse[]; items?: ReviewResponse[]; results?: ReviewResponse[] }
    >(mode, `${path}/interpretations?offset=0&limit=50`),
    request<ReviewResponse | null>(mode, `${path}/interpretations/latest`),
  ]);
  // A transient chat failure stays visible instead of appearing to be an empty conversation.
  if (!chat.ok && chat.status !== 404) return chat;
  const payload = history.ok ? history.data : null;
  const reviews = Array.isArray(payload)
    ? payload
    : (payload?.interpretations ?? payload?.items ?? payload?.results ?? []);
  return {
    ok: true as const,
    data: {
      title: detail.data.case.title,
      status: detail.data.case.status,
      messages: (chat.ok ? chat.data : (detail.data.chats ?? [])).map(mapChatMessage),
      reviews: [
        ...(latest.ok && latest.data ? [latest.data] : []),
        ...reviews,
        ...(detail.data.interpretation ? [detail.data.interpretation] : []),
      ].map(mapReview),
    },
  };
}

export async function connectFloChat(caseId: string, mode: ChatMode) {
  if (!caseSchema.safeParse(caseId).success)
    return { ok: false as const, status: 400, message: 'Invalid case.' };
  if (mode === 'patient') {
    const restored = await restoreSession();
    if (restored !== 'restored')
      return {
        ok: false as const,
        status: restored === 'expired' ? 401 : 503,
        message: 'Your session could not be renewed.',
      };
  }
  const access = await request<Snapshot>(mode, `/api/v1/cases/${caseId}/full`);
  if (!access.ok) return access;
  const credential = mode === 'guest' ? await getGuestId() : await getChatTokenAction();
  if (!credential) return { ok: false as const, status: 401, message: 'Your session has expired.' };
  return {
    ok: true as const,
    data: mode === 'guest' ? { guest_session_id: credential } : { token: credential },
  };
}

export async function sendFloChat(caseId: string, mode: ChatMode, text: string) {
  const parsed = z.string().trim().min(1).max(2000).safeParse(text);
  if (!caseSchema.safeParse(caseId).success || !parsed.success)
    return { ok: false as const, status: 400, message: 'Enter a message of 1–2000 characters.' };
  if (mode === 'guest') {
    const history = await loadFloChat(caseId, mode);
    if (!history.ok) return history;
    if (history.data.messages.filter((message) => message.senderType === 'patient').length >= 3)
      return {
        ok: false as const,
        status: 429,
        message: 'Create an account to continue your conversation.',
      };
  }
  const result = await request<ChatResponse>(mode, `/api/v1/cases/${caseId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender_type: 'patient',
      content: { message: parsed.data },
      medical_case_id: caseId,
    }),
  });
  if (!result.ok) return result;
  return { ok: true as const, data: result.data?.id ? mapChatMessage(result.data) : null };
}
