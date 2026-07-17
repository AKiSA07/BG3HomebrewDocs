import type { LSTagSkipReason, LSTagSpan } from '../types.js';

const openTagPattern = /<LSTag\b([^>]*)>/gi;
const closeTag = '</LSTag>';

function makeKey(type?: string, tooltip?: string, info?: string): string {
  return `${type ?? ''}\u0000${tooltip ?? ''}\u0000${info ?? ''}`;
}

function decodeAttributeValue(value: string): string {
  return value.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

export function parseLSTagAttributes(attributeText: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrPattern = /([A-Za-z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
  for (const match of attributeText.matchAll(attrPattern)) {
    attrs[match[1]] = decodeAttributeValue(match[3] ?? match[4] ?? '');
  }
  return attrs;
}

function skipReasonFor(kind: LSTagSpan['kind'], type: string | undefined, innerText: string): LSTagSkipReason | undefined {
  if (kind === 'malformed-self-closing') {
    return 'malformed';
  }
  if (kind === 'self-closing') {
    return 'self-closing';
  }
  if (type === 'Image') {
    return 'image';
  }
  if (innerText.trim().length === 0) {
    return 'empty-inner';
  }
  return undefined;
}

function createSpan(raw: string, attributeText: string, innerText: string, start: number, end: number, kind: LSTagSpan['kind']): LSTagSpan {
  const attrs = parseLSTagAttributes(attributeText);
  const type = attrs.Type;
  const tooltip = attrs.Tooltip;
  const info = attrs.Info;
  const skipReason = skipReasonFor(kind, type, innerText);
  return {
    raw,
    kind,
    innerText,
    attrs,
    type,
    tooltip,
    info,
    key: makeKey(type, tooltip, info),
    start,
    end,
    skipped: skipReason !== undefined,
    skipReason,
  };
}

export function parseLSTagSpans(decodedText: string): LSTagSpan[] {
  const spans: LSTagSpan[] = [];
  openTagPattern.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = openTagPattern.exec(decodedText)) !== null) {
    const start = match.index;
    const openRaw = match[0];
    const attributeText = match[1] ?? '';
    const openEnd = openTagPattern.lastIndex;
    const isSelfClosing = /\/\s*$/.test(attributeText);

    if (isSelfClosing) {
      const closeStart = decodedText.indexOf(closeTag, openEnd);
      const hasImmediateMalformedClose = closeStart === openEnd;
      const end = hasImmediateMalformedClose ? openEnd + closeTag.length : openEnd;
      const kind = hasImmediateMalformedClose ? 'malformed-self-closing' : 'self-closing';
      const raw = decodedText.slice(start, end);
      spans.push(createSpan(raw, attributeText.replace(/\/\s*$/, ''), '', start, end, kind));
      openTagPattern.lastIndex = end;
      continue;
    }

    const closeStart = decodedText.indexOf(closeTag, openEnd);
    if (closeStart === -1) {
      spans.push(createSpan(openRaw, attributeText, '', start, openEnd, 'self-closing'));
      continue;
    }

    const end = closeStart + closeTag.length;
    const innerText = decodedText.slice(openEnd, closeStart);
    const raw = decodedText.slice(start, end);
    spans.push(createSpan(raw, attributeText, innerText, start, end, 'paired'));
    openTagPattern.lastIndex = end;
  }

  return spans;
}

export function isTranslatableLSTag(span: LSTagSpan): boolean {
  return span.kind === 'paired' && span.innerText.trim().length > 0 && span.type !== 'Image';
}
