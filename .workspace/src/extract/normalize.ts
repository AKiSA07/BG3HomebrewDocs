import { parseLSTagSpans } from '../parse/lstag.js';
import type { NormalizedTextPair, PlaceholderCheck } from '../types.js';

const placeholderPattern = /\[\d+\]/g;
const brPattern = /<br\s*\/?>/gi;
const cjkPattern = /[\u3400-\u9fff\uf900-\ufaff]/;

export function normalizeWhitespace(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function extractPlaceholders(text: string): string[] {
  return text.match(placeholderPattern) ?? [];
}

export function comparePlaceholders(en: string, cn: string): PlaceholderCheck {
  const enPlaceholders = extractPlaceholders(en);
  const cnPlaceholders = extractPlaceholders(cn);
  return {
    en: enPlaceholders,
    cn: cnPlaceholders,
    sameSequence: enPlaceholders.length === cnPlaceholders.length && enPlaceholders.every((value, index) => value === cnPlaceholders[index]),
  };
}

export function countBr(text: string): number {
  return text.match(brPattern)?.length ?? 0;
}

export function countLSTag(text: string): number {
  return parseLSTagSpans(text).length;
}

export function stripLSTagMarkup(text: string): string {
  return normalizeWhitespace(text.replace(/<LSTag\b[^>]*>([\s\S]*?)<\/LSTag>/gi, '$1').replace(/<LSTag\b[^>]*\/>/gi, ''));
}

export function asciiRatio(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  let ascii = 0;
  for (const char of trimmed) {
    if (char.charCodeAt(0) <= 0x7f) {
      ascii += 1;
    }
  }
  return ascii / [...trimmed].length;
}

export function hasCjk(text: string): boolean {
  return cjkPattern.test(text);
}

export function isAsciiOnlyCn(cn: string): boolean {
  return !hasCjk(cn) && asciiRatio(cn) >= 0.8;
}

export function normalizeTextPair(en: string, cn: string): NormalizedTextPair {
  const placeholders = comparePlaceholders(en, cn);
  return {
    en,
    cn,
    normalizedEn: normalizeWhitespace(en),
    normalizedCn: normalizeWhitespace(cn),
    placeholders,
    enBrCount: countBr(en),
    cnBrCount: countBr(cn),
    enLstagCount: countLSTag(en),
    cnLstagCount: countLSTag(cn),
    exactSameAsEn: cn.trim() === en.trim(),
    asciiOnlyCn: isAsciiOnlyCn(cn),
  };
}
