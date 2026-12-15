'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Button } from '@clinsight/ui';
import { requestSecondOpinionAction } from '@/actions/patient-data';
import type { ChatMessage } from '@/lib/patient-api';
import { FloConversation } from './chat/FloConversation';

export function ChatPanel({
  caseId,
}: {
  caseId: string;
  messages: ChatMessage[];
  suggestedQuestions?: string[];
  hasLabs?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState('');
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/chat/${encodeURIComponent(caseId)}`}
          className="inline-flex min-h-11 items-center text-sm font-medium text-primary-blue underline"
        >
          Open full chat
        </Link>
        <Button
          variant="outline"
          size="sm"
          className="min-h-11 w-full whitespace-normal sm:w-auto"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await requestSecondOpinionAction(caseId);
              setNotice(result.ok ? 'Your second-opinion request has been sent.' : result.message);
            })
          }
        >
          Get a doctor’s second opinion
        </Button>
      </div>
      {notice && (
        <p role="status" className="text-sm text-slate-600">
          {notice}
        </p>
      )}
      <FloConversation key={caseId} caseId={caseId} mode="patient" fullPage={false} />
    </section>
  );
}
