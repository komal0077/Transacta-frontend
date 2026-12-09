/**
 * Minimal markdown parser for assistant chat messages: turns markdown text
 * into a list of typed blocks that a template can render with @switch,
 * instead of producing an HTML string. Chosen over innerHTML/DomSanitizer
 * because that path silently failed to render content elsewhere in this
 * app (see the Icon component) -- rendering through real template bindings
 * sidesteps that risk entirely and needs no sanitizer bypass.
 *
 * Deliberately not a full CommonMark implementation: it covers the subset
 * the RAG model actually emits (headers, bold/italic, inline code, fenced
 * code blocks, bullet/numbered lists, paragraphs, horizontal rules).
 */

export type InlineSegment =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'code'; text: string };

export type MarkdownBlock =
  | { kind: 'heading'; level: number; segments: InlineSegment[] }
  | { kind: 'paragraph'; segments: InlineSegment[] }
  | { kind: 'list'; ordered: boolean; items: InlineSegment[][] }
  | { kind: 'code'; text: string }
  | { kind: 'rule' };

function parseInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  // bold (** or __), italic (* or _), inline code (`), in one pass so
  // markers don't get misread across tokens (e.g. "**" inside "*a*").
  const pattern = /`([^`]+)`|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', text: text.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      segments.push({ kind: 'code', text: match[1] });
    } else if (match[2] !== undefined) {
      segments.push({ kind: 'bold', text: match[2] });
    } else if (match[3] !== undefined) {
      segments.push({ kind: 'bold', text: match[3] });
    } else if (match[4] !== undefined) {
      segments.push({ kind: 'italic', text: match[4] });
    } else if (match[5] !== undefined) {
      segments.push({ kind: 'italic', text: match[5] });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ kind: 'text', text: text.slice(lastIndex) });
  }

  return segments;
}

export function parseMarkdown(source: string): MarkdownBlock[] {
  if (!source) return [];

  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];

  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let currentList: { kind: 'list'; ordered: boolean; items: InlineSegment[][] } | null = null;
  let paragraphBuffer: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuffer.length > 0) {
      blocks.push({ kind: 'paragraph', segments: parseInline(paragraphBuffer.join(' ')) });
      paragraphBuffer = [];
    }
  };

  const closeList = () => {
    if (currentList) {
      blocks.push(currentList);
      currentList = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        blocks.push({ kind: 'code', text: codeBuffer.join('\n') });
        codeBuffer = [];
        inCodeBlock = false;
      } else {
        flushParagraph();
        closeList();
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(rawLine);
      continue;
    }

    if (line.trim() === '') {
      flushParagraph();
      closeList();
      continue;
    }

    const headerMatch = /^(#{1,6})\s+(.*)$/.exec(line);
    if (headerMatch) {
      flushParagraph();
      closeList();
      blocks.push({
        kind: 'heading',
        level: headerMatch[1].length,
        segments: parseInline(headerMatch[2])
      });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      flushParagraph();
      closeList();
      blocks.push({ kind: 'rule' });
      continue;
    }

    const bulletMatch = /^[-*+]\s+(.*)$/.exec(line.trim());
    if (bulletMatch) {
      flushParagraph();
      if (!currentList || currentList.ordered) {
        closeList();
        currentList = { kind: 'list', ordered: false, items: [] };
      }
      currentList.items.push(parseInline(bulletMatch[1]));
      continue;
    }

    const numberedMatch = /^\d+[.)]\s+(.*)$/.exec(line.trim());
    if (numberedMatch) {
      flushParagraph();
      if (!currentList || !currentList.ordered) {
        closeList();
        currentList = { kind: 'list', ordered: true, items: [] };
      }
      currentList.items.push(parseInline(numberedMatch[1]));
      continue;
    }

    closeList();
    paragraphBuffer.push(line.trim());
  }

  if (inCodeBlock) {
    blocks.push({ kind: 'code', text: codeBuffer.join('\n') });
  }
  flushParagraph();
  closeList();

  return blocks;
}
