// Ported from the Patient mobile ChatBubble.
type FormattedBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; text: string }
  | { type: 'bullet'; text: string }
  | { type: 'numbered'; marker: string; text: string };

export function formatAiMessage(text: string): FormattedBlock[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .flatMap((section): FormattedBlock[] => {
      const lines = section
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      if (lines.length === 0) return [];

      return parseMarkdownLines(lines);
    });
}

function parseMarkdownLines(lines: string[]): FormattedBlock[] {
  const blocks: FormattedBlock[] = [];
  let paragraphLines: string[] = [];

  function flushParagraph() {
    if (paragraphLines.length === 0) return;
    blocks.push({ text: cleanMarkdownBlockText(paragraphLines.join(' ')), type: 'paragraph' });
    paragraphLines = [];
  }

  for (const line of lines) {
    const heading = line.match(/^\s*#{1,6}\s*(.+?)\s*#{0,6}\s*$/);
    if (heading) {
      flushParagraph();
      blocks.push({ text: cleanMarkdownBlockText(heading[1]), type: 'heading' });
      continue;
    }

    const numbered = line.match(/^(\d+[.)])\s+(.+)$/);
    if (numbered) {
      flushParagraph();
      blocks.push({
        marker: numbered[1],
        text: cleanMarkdownBlockText(numbered[2]),
        type: 'numbered',
      });
      continue;
    }

    if (/^[-*\u2022]\s+/.test(line)) {
      flushParagraph();
      blocks.push({
        text: cleanMarkdownBlockText(line.replace(/^[-*\u2022]\s+/, '')),
        type: 'bullet',
      });
      continue;
    }

    paragraphLines.push(line);
  }

  flushParagraph();
  return blocks;
}

function cleanMarkdownBlockText(text: string) {
  return cleanMarkdownHeadings(text).trim();
}

export function parseInlineMarkdown(text: string) {
  const segments: { text: string; bold: boolean }[] = [];
  const boldPattern = /(\*\*|__)(.+?)\1/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = boldPattern.exec(text)) !== null) {
    const plainText = cleanInlineText(text.slice(lastIndex, match.index));
    if (plainText.length > 0) segments.push({ bold: false, text: plainText });

    const boldText = cleanInlineText(match[2]);
    if (boldText.length > 0) segments.push({ bold: true, text: boldText });

    lastIndex = match.index + match[0].length;
  }

  const trailingText = cleanInlineText(text.slice(lastIndex));
  if (trailingText.length > 0) segments.push({ bold: false, text: trailingText });

  return segments.length > 0 ? segments : [{ bold: false, text: cleanInlineText(text) }];
}

function cleanInlineText(text: string) {
  return cleanMarkdownHeadings(text)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');
}

function cleanMarkdownHeadings(text: string) {
  return text.replace(/^\s*#{1,6}\s*/gm, '').replace(/\s+#{1,6}\s*$/gm, '');
}
