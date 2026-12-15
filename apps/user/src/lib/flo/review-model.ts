import type { AiReviewResult, ValueBreakdown } from './review-types';

// Ported from the Patient mobile ChatInterpretationCard.
type ValueGroup = 'watch' | 'good' | 'other';
type ReviewMetaKind = 'confidence' | 'risk';

const WATCH_STATUS_TERMS = [
  'abnormal',
  'above',
  'attention',
  'below',
  'borderline',
  'critical',
  'elevated',
  'flagged',
  'high',
  'low',
  'out of range',
  'outside',
];
const GOOD_STATUS_TERMS = ['normal', 'ok', 'optimal', 'within'];
const PRESERVED_METRIC_ACRONYMS = new Set([
  'ALT',
  'AST',
  'CRP',
  'ESR',
  'HDL',
  'LDL',
  'MCH',
  'MCHC',
  'MCV',
  'RBC',
  'TSH',
  'WBC',
]);

export function getReviewValues(values: AiReviewResult['valueBreakdown']) {
  return Array.isArray(values) ? values : [];
}

export function groupValues(values: ValueBreakdown[]) {
  return values.reduce(
    (groups, item) => {
      groups[getValueGroup(item)].push(item);
      return groups;
    },
    {
      good: [] as ValueBreakdown[],
      other: [] as ValueBreakdown[],
      watch: [] as ValueBreakdown[],
    },
  );
}

export function getValueGroup(item: ValueBreakdown): ValueGroup {
  const status = getStatusText(item).toLowerCase();
  if (!status) return 'other';
  if (WATCH_STATUS_TERMS.some((term) => status.includes(term))) return 'watch';
  if (GOOD_STATUS_TERMS.some((term) => status.includes(term))) return 'good';
  return 'other';
}

export function getReviewCounts(review: AiReviewResult, groups: ReturnType<typeof groupValues>) {
  return {
    needingAttention:
      typeof review.markersNeedingAttention === 'number'
        ? review.markersNeedingAttention
        : groups.watch.length,
    withinRange:
      typeof review.markersWithinRange === 'number'
        ? review.markersWithinRange
        : groups.good.length,
  };
}

export function getVerdict(
  counts: ReturnType<typeof getReviewCounts>,
  groups: ReturnType<typeof groupValues>,
) {
  if (counts.needingAttention > 0) {
    return {
      title: `${counts.needingAttention} value${
        counts.needingAttention === 1 ? '' : 's'
      } need attention`,
      body: 'These are worth asking about first.',
    };
  }

  if (counts.withinRange > 0 && groups.other.length === 0) {
    return {
      title: 'The values Flo read are within range',
      body: 'No extracted value was marked as outside range in this upload.',
    };
  }

  return {
    title: 'Review ready',
    body: 'Some values may need more context. Ask Flo a question if anything is unclear.',
  };
}

export function getReviewMeta(review: AiReviewResult) {
  return [
    review.confidence
      ? { kind: 'confidence' as const, label: 'Confidence', value: capitalize(review.confidence) }
      : null,
    review.riskLevel
      ? { kind: 'risk' as const, label: 'Risk', value: capitalize(review.riskLevel) }
      : null,
  ].filter((item): item is { kind: ReviewMetaKind; label: string; value: string } => Boolean(item));
}

export function getMetaInfoTitle(kind: ReviewMetaKind) {
  return kind === 'confidence' ? 'About confidence' : 'About risk';
}

export function getMetaInfoText(kind: ReviewMetaKind) {
  if (kind === 'confidence') {
    return 'How clearly Flo could read and interpret this upload.';
  }

  return 'How much attention the extracted values may need. This is not a diagnosis.';
}

export function getCountLabel(count: number) {
  return `${count} value${count === 1 ? '' : 's'}`;
}

export function getSuggestedQuestions(review: AiReviewResult, watchValues: ValueBreakdown[]) {
  const fallbackQuestions =
    watchValues.length > 0
      ? [
          `What does ${getMetricText(watchValues[0])} mean for me?`,
          'Which result needs the most attention?',
          'What should I ask a clinician about this?',
        ]
      : [
          'Which results look reassuring?',
          'Is there anything I should keep monitoring?',
          'What should I compare with my next test?',
        ];

  const backendQuestions = Array.isArray(review.suggestedQuestions)
    ? review.suggestedQuestions
        .filter((question): question is string => typeof question === 'string')
        .map(normalizeQuestionText)
        .filter(Boolean)
    : [];

  const questions =
    backendQuestions.length >= 2
      ? backendQuestions
      : [...backendQuestions, ...fallbackQuestions.slice(0, 2 - backendQuestions.length)];

  return questions
    .map(normalizeQuestionText)
    .filter((question, index, questions) => question && questions.indexOf(question) === index);
}

export function getMetricText(item: ValueBreakdown) {
  return typeof item.metric === 'string' && item.metric.trim()
    ? formatMetricLabel(item.metric)
    : 'This value';
}

export function getStatusText(item: ValueBreakdown) {
  if (typeof item.status !== 'string') return '';

  return formatResultLabel(item.status);
}

export function getAccessibleStatusText(item: ValueBreakdown, groupLabel: string) {
  return getStatusText(item) || groupLabel;
}

export function getValueText(item: ValueBreakdown) {
  if (isMissingValue(item.value)) return 'Missing value';

  const value = formatValueLabel(item.value);
  const unit = typeof item.unit === 'string' ? item.unit : '';
  return [value, unit].filter(Boolean).join(' ');
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatResultLabel(value: string) {
  const normalized = value.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

  return normalized ? capitalize(normalized) : '';
}

export function formatValueLabel(value: ValueBreakdown['value']) {
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'string') return 'Missing value';

  const normalized = value.trim();
  if (!normalized || isMissingValue(normalized)) return 'Missing value';

  return normalized;
}

export function isMissingValue(value: ValueBreakdown['value']) {
  if (typeof value !== 'string') return value === null || value === undefined;

  const normalized = value.trim().toLowerCase();
  return (
    !normalized ||
    normalized === 'none' ||
    normalized === 'null' ||
    normalized === 'n/a' ||
    normalized === 'not reported' ||
    normalized === 'not extracted'
  );
}

export function formatMetricLabel(value: string) {
  const normalized = value.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return '';

  return normalized
    .split(' ')
    .map((word) => {
      const upperWord = word.toUpperCase();
      if (PRESERVED_METRIC_ACRONYMS.has(upperWord)) return upperWord;
      if (/^[A-Z0-9]+$/.test(word) && word.length <= 4) return upperWord;
      if (/[a-z]/.test(word) && /[A-Z]/.test(word)) return word;

      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export function normalizeQuestionText(value: string) {
  const text = cleanMarkdownHeadings(value)
    .replace(/^[-*\d.)\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return '';

  return text.endsWith('?') ? text : `${text}?`;
}

function cleanMarkdownHeadings(text: string) {
  return text
    .replace(/^\s*#{1,6}\s*/gm, '')
    .replace(/\s+#{1,6}\s*$/gm, '')
    .trim();
}
