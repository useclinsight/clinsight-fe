'use client';

import { FloConversation } from './chat/FloConversation';

export function GuestChat({
  caseId,
}: {
  caseId: string;
  messages?: { id: string; sender_type: string; content: Record<string, unknown> }[];
  questions?: string[];
  summary?: string;
}) {
  return <FloConversation key={caseId} caseId={caseId} mode="guest" fullPage={false} />;
}
