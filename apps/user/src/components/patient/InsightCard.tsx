import Link from 'next/link';
import { labChatPath, labReviewPath, type UploadOrigin } from '@/lib/lab-upload';
import { insightAge } from '@/lib/insight-display';
import { HomeReportActions } from './HomeReportActions';
import type { MedicalCase } from '@/lib/patient-api';

export function InsightCard({
  report,
  origin,
  now,
}: {
  report: MedicalCase;
  origin: UploadOrigin;
  now: number;
}) {
  const title = report.title || 'Lab report';
  const href =
    report.status !== 'complete'
      ? labReviewPath('patient', report.id, origin)
      : labChatPath('patient', report.id, origin);
  return (
    <li className="flex min-w-0 items-center gap-3 rounded-xl border border-[#f0f0f0] bg-[#fafafa] p-4">
      <Link
        href={href}
        aria-label={`Lab insight: ${title}. ${insightAge(report.created_at, now)}.`}
        className="min-w-0 flex-1 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-primary-blue"
      >
        <h3 className="truncate text-base leading-6 font-medium text-[#111827]">{title}</h3>
        <time dateTime={report.created_at} className="mt-1 block text-sm leading-5 text-[#374151]">
          {insightAge(report.created_at, now)}
        </time>
      </Link>
      <HomeReportActions
        caseId={report.id}
        title={title}
        canDownload={report.status === 'complete'}
        viewHref={href}
      />
    </li>
  );
}
