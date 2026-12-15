import type { AiReviewResult } from './review-types';
import type { ChatMessage } from './chat-types';
import { hasRenderableReviewContent } from './interpretation';
type TimelineItem =
  | {
      id: string;
      index: number;
      timestamp: number;
      type: 'interpretation';
      review: AiReviewResult;
    }
  | {
      id: string;
      index: number;
      timestamp: number;
      type: 'message';
      message: ChatMessage;
    };

export function buildTimeline(messages: ChatMessage[], reviews: AiReviewResult[]): TimelineItem[] {
  const items: TimelineItem[] = messages.map((message, index) => ({
    id: `message-${message.id}`,
    index,
    message,
    timestamp: getTimestamp(message.sentAt),
    type: 'message',
  }));

  for (const [index, review] of reviews.entries()) {
    items.push({
      id: `interpretation-${review.id ?? review.generatedAt ?? index}`,
      index: messages.length + index,
      review,
      timestamp: getTimestamp(review.generatedAt),
      type: 'interpretation',
    });
  }

  return items.sort((a, b) => a.timestamp - b.timestamp || a.index - b.index);
}

function getTimestamp(value?: string) {
  if (!value) return 0;

  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

export function getTimelineReviews(history: AiReviewResult[] | undefined, latest?: AiReviewResult) {
  const source = latest ? [...(history ?? []), latest] : (history ?? []);
  const seen = new Set<string>();

  return source
    .filter(hasRenderableReviewContent)
    .filter((review) => {
      const identity = getReviewIdentity(review);
      if (!identity || seen.has(identity)) return false;

      seen.add(identity);
      return true;
    })
    .sort((a, b) => getTimestamp(a.generatedAt) - getTimestamp(b.generatedAt));
}

function getReviewIdentity(review?: AiReviewResult | null) {
  if (!review) return null;
  return review.id ?? `${review.status}:${review.generatedAt ?? ''}`;
}
