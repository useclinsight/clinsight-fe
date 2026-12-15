import type { AiReviewResult } from './review-types';

export function hasRenderableReviewContent(review: AiReviewResult) {
  if (review.status !== 'complete' && review.status !== 'completed') return false;

  const hasSummary = typeof review.summary === 'string' && review.summary.trim().length > 0;
  const hasValues = review.valueBreakdown?.some((item) => {
    const hasMetric = typeof item.metric === 'string' && item.metric.trim().length > 0;
    const hasValue =
      item.value !== null &&
      item.value !== undefined &&
      (typeof item.value !== 'string' || item.value.trim().length > 0);
    return hasMetric || hasValue;
  });
  const hasMarkerCounts =
    typeof review.markersWithinRange === 'number' ||
    typeof review.markersNeedingAttention === 'number';

  return Boolean(hasSummary || hasValues || hasMarkerCounts);
}
