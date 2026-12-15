'use client';

import { useState } from 'react';
import type { AiReviewResult, ValueBreakdown } from '@/lib/flo/review-types';
import {
  getReviewValues,
  groupValues,
  getSuggestedQuestions,
  getReviewCounts,
  getVerdict,
  getReviewMeta,
  getMetaInfoTitle,
  getMetaInfoText,
  getCountLabel,
  getMetricText,
  getValueText,
  getAccessibleStatusText,
} from '@/lib/flo/review-model';
import { FloFormattedMessage } from './FloFormattedMessage';

function Findings({
  title,
  intro,
  values,
  expandable = false,
}: {
  title: string;
  intro: string;
  values: ValueBreakdown[];
  expandable?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!values.length) return null;
  return (
    <section className="space-y-[9px] rounded-[10px] border border-[#d1d5db] bg-white p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-[13px] leading-[18px] font-semibold">{title}</h3>
        <span className="text-xs text-[#6b7280]">{getCountLabel(values.length)}</span>
      </div>
      <p className="text-xs leading-[18px] text-[#6b7280]">{intro}</p>
      {(expanded || !expandable ? values : values.slice(0, 3)).map((value, index) => (
        <div
          key={index}
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] items-start gap-3 rounded-lg border border-[#f0f0f0] bg-[#fafafa] px-2.5 py-[9px]"
        >
          <div className="min-w-0 space-y-[5px]">
            <p className="text-[13px] leading-[18px] font-medium">{getMetricText(value)}</p>
            <p className="text-xs leading-[17px] text-[#374151]">
              {getAccessibleStatusText(value, title)}
            </p>
          </div>
          <p className="min-w-0 [overflow-wrap:anywhere] text-right text-[13px] leading-[18px] font-medium">
            {getValueText(value)}
          </p>
        </div>
      ))}
      {expandable && !expanded && values.length > 3 && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label={`Show ${values.length - 3} more ${title.toLowerCase()} values`}
          className="min-h-11 px-1 text-xs font-medium text-primary-blue"
        >
          Show {values.length - 3} more
        </button>
      )}
    </section>
  );
}

export function FloReviewCard({
  review,
  onQuestionPress,
}: {
  review: AiReviewResult;
  onQuestionPress: (question: string) => void;
}) {
  const [activeMeta, setActiveMeta] = useState<'risk' | 'confidence' | null>(null);
  const groups = groupValues(getReviewValues(review.valueBreakdown));
  const verdict = getVerdict(getReviewCounts(review, groups), groups);
  const meta = getReviewMeta(review);
  const questions = getSuggestedQuestions(review, groups.watch).slice(0, 4);
  return (
    <article
      aria-label="Flo's review"
      className="w-full min-w-0 max-w-xl space-y-[14px] rounded-xl [overflow-wrap:anywhere] sm:w-[88%] bg-[#fafafa] p-3 text-[#111827]"
    >
      <div className="space-y-[9px]">
        <h2 className="text-base leading-[22px] font-medium">Flo&apos;s review</h2>
        {!!meta.length && (
          <div className="flex gap-2">
            {meta.map((item) => (
              <button
                key={item.kind}
                type="button"
                aria-expanded={activeMeta === item.kind}
                aria-label={`${item.label}: ${item.value}. Shows what ${item.label.toLowerCase()} means.`}
                onClick={() => setActiveMeta(activeMeta === item.kind ? null : item.kind)}
                className={
                  'min-h-12 flex-1 rounded-lg border bg-white px-[9px] py-[7px] text-left ' +
                  (activeMeta === item.kind ? 'border-primary-blue' : 'border-[#d1d5db]')
                }
              >
                <span className="block text-[11px] leading-[15px] text-[#6b7280]">
                  {item.label}
                </span>
                <span className="block text-[13px] leading-[18px] font-semibold">{item.value}</span>
              </button>
            ))}
          </div>
        )}
        {activeMeta && (
          <div className="space-y-[3px] rounded-lg border border-[#d1d5db] bg-white px-2.5 py-[9px]">
            <h3 className="text-xs font-semibold">{getMetaInfoTitle(activeMeta)}</h3>
            <p className="text-xs leading-[18px] text-[#374151]">{getMetaInfoText(activeMeta)}</p>
          </div>
        )}
      </div>
      <section className="space-y-[5px] rounded-[10px] border border-[#f0f0f0] bg-white p-2.5">
        <h3 className="text-[13px] leading-[18px] font-semibold">Key takeaway</h3>
        {review.summary ? (
          <FloFormattedMessage text={review.summary} compact />
        ) : (
          <>
            <p className="text-[15px] font-semibold">{verdict.title}</p>
            <p className="text-[15px] leading-[22px] text-[#374151]">{verdict.body}</p>
          </>
        )}
      </section>
      <Findings
        title="Needs attention"
        intro="These were read as outside range or flagged."
        values={groups.watch}
      />
      <Findings
        title="Within range"
        intro="These were read as normal or in range."
        values={groups.good}
        expandable
      />
      <Findings
        title="Needs context"
        intro="Flo read these, but the status was not clear enough to classify."
        values={groups.other}
        expandable
      />
      {!!questions.length && (
        <section className="space-y-2">
          <h3 className="text-[13px] font-medium text-[#374151]">Suggested follow-up questions</h3>
          {questions.map((question) => (
            <button
              key={question}
              type="button"
              aria-label={`Ask Flo: ${question}`}
              onClick={() => onQuestionPress(question)}
              className="block min-h-12 w-full rounded-[10px] border border-[#d1d5db] bg-white px-3 py-[9px] text-left text-[13px] leading-[18px] text-primary-blue hover:bg-primary-subtle"
            >
              {question}
            </button>
          ))}
        </section>
      )}
    </article>
  );
}
