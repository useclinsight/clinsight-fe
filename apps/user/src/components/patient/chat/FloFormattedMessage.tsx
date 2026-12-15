import { formatAiMessage, parseInlineMarkdown } from '@/lib/flo/format-message';

function Inline({ text }: { text: string }) {
  return parseInlineMarkdown(text).map((segment, index) =>
    segment.bold ? (
      <strong key={index} className="font-semibold">
        {segment.text}
      </strong>
    ) : (
      segment.text
    ),
  );
}

export function FloFormattedMessage({
  text,
  compact = false,
}: {
  text: string;
  compact?: boolean;
}) {
  return (
    <div
      className={
        'min-w-0 space-y-3 text-[#494949] [overflow-wrap:anywhere] ' +
        (compact ? 'text-[15px] leading-[22px]' : 'text-base leading-6 tracking-[-0.16px]')
      }
    >
      {formatAiMessage(text).map((block, index) => {
        if (block.type === 'heading')
          return (
            <p key={index} className="font-semibold text-[#1b1b1b]">
              <Inline text={block.text} />
            </p>
          );
        if (block.type === 'bullet' || block.type === 'numbered')
          return (
            <div key={index} className="flex gap-2">
              <span aria-hidden="true" className="shrink-0">
                {block.type === 'bullet' ? '•' : block.marker}
              </span>
              <p className="min-w-0">
                <Inline text={block.text} />
              </p>
            </div>
          );
        return (
          <p key={index}>
            <Inline text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
