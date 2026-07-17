import type { TermDictionary } from '../types.js';
import { tokenizationDefaults } from './config.js';

export interface TermTokenIndex {
  byFirstChar: Map<string, string[]>;
}

function isCjk(char: string): boolean {
  return /[\p{Script=Han}]/u.test(char);
}

export function normalizeTermToken(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

function normalizeForPlainText(text: string): string {
  return text.replace(/\s+/g, ' ');
}

function pushToken(tokens: string[], token: string): void {
  if (token.length > 0) {
    tokens.push(token);
  }
}

export function tokenizeBasic(text: string): string[] {
  const normalized = normalizeForPlainText(text);
  const tokens: string[] = [];
  const cjkChars: Array<{ char: string; index: number }> = [];
  const wordPattern = /[\p{Script=Han}]|[A-Za-z0-9]+(?:[._'’-][A-Za-z0-9]+)*/gu;
  for (const match of normalized.matchAll(wordPattern)) {
    const value = match[0];
    const index = match.index ?? 0;
    if (isCjk(value)) {
      if (!tokenizationDefaults.chineseStopChars.has(value)) {
        pushToken(tokens, value);
      }
      cjkChars.push({ char: value, index });
    } else {
      pushToken(tokens, value.toLocaleLowerCase('en-US'));
    }
  }
  for (let index = 0; index < cjkChars.length - 1; index += 1) {
    const current = cjkChars[index];
    const next = cjkChars[index + 1];
    if (next.index - current.index <= 2) {
      const bigram = `${current.char}${next.char}`;
      if (![...bigram].every((char) => tokenizationDefaults.chineseStopChars.has(char))) {
        pushToken(tokens, bigram);
      }
    }
  }
  return tokens;
}

function addAlias(aliases: Set<string>, value: string | undefined, minLength: number): void {
  if (value === undefined) {
    return;
  }
  const normalized = normalizeTermToken(value);
  if (normalized.length >= minLength) {
    aliases.add(normalized);
  }
}

export function buildTermTokenIndex(dict: TermDictionary): TermTokenIndex {
  const aliases = new Set<string>();
  for (const entry of dict.entries) {
    addAlias(aliases, entry.en, tokenizationDefaults.minEnTermLength);
    for (const sense of entry.senses) {
      addAlias(aliases, sense.preferredCn, tokenizationDefaults.minCnTermLength);
      for (const variant of sense.translations) {
        addAlias(aliases, variant.cn, tokenizationDefaults.minCnTermLength);
      }
    }
  }

  const byFirstChar = new Map<string, string[]>();
  for (const alias of aliases) {
    const firstChar = alias[0];
    const existing = byFirstChar.get(firstChar);
    if (existing === undefined) {
      byFirstChar.set(firstChar, [alias]);
    } else {
      existing.push(alias);
    }
  }
  for (const candidates of byFirstChar.values()) {
    candidates.sort((left, right) => right.length - left.length || left.localeCompare(right));
  }
  return { byFirstChar };
}

export function injectTermTokens(text: string, termIndex?: TermTokenIndex): string[] {
  if (termIndex === undefined) {
    return [];
  }
  const normalizedText = normalizeTermToken(text);
  const seen = new Set<string>();
  const uniqueChars = new Set(normalizedText);
  for (const char of uniqueChars) {
    const candidates = termIndex.byFirstChar.get(char);
    if (candidates === undefined) {
      continue;
    }
    for (const candidate of candidates) {
      if (seen.size >= tokenizationDefaults.maxInjectedTermsPerChunk) {
        break;
      }
      if (normalizedText.includes(candidate)) {
        seen.add(`term:${candidate}`);
      }
    }
  }
  return [...seen].sort();
}

export function tokenizeText(text: string, termIndex?: TermTokenIndex): string[] {
  return [...tokenizeBasic(text), ...injectTermTokens(text, termIndex)];
}
