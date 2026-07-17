import fs from 'node:fs';
import path from 'node:path';
import { termDictionaryPath } from '../config.js';
import type { TermDictionary, TermEntry, TermSense, TermSourceKind } from '../types.js';

export interface DictionaryIndex {
  exactEn: Map<string, TermEntry[]>;
  lowercaseEn: Map<string, TermEntry[]>;
  normalizedEn: Map<string, TermEntry[]>;
  byType: Map<string, TermEntry[]>;
  bySourceKind: Map<TermSourceKind, TermEntry[]>;
}

const indexStore = new WeakMap<TermDictionary, DictionaryIndex>();

export function normalizeSearchText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

export function lowercaseSearchText(text: string): string {
  return text.toLocaleLowerCase('en-US');
}

export function effectiveSenseType(sense: TermSense): string | undefined {
  return sense.type ?? (sense.tooltip !== undefined ? 'Tooltip' : undefined);
}

function addToMap<K>(map: Map<K, TermEntry[]>, key: K, entry: TermEntry): void {
  const existing = map.get(key);
  if (existing === undefined) {
    map.set(key, [entry]);
    return;
  }
  if (!existing.some((item) => item.id === entry.id)) {
    existing.push(entry);
  }
}

export function buildDictionaryIndex(dict: TermDictionary): DictionaryIndex {
  const index: DictionaryIndex = {
    exactEn: new Map<string, TermEntry[]>(),
    lowercaseEn: new Map<string, TermEntry[]>(),
    normalizedEn: new Map<string, TermEntry[]>(),
    byType: new Map<string, TermEntry[]>(),
    bySourceKind: new Map<TermSourceKind, TermEntry[]>(),
  };

  for (const entry of dict.entries) {
    addToMap(index.exactEn, entry.en, entry);
    addToMap(index.lowercaseEn, lowercaseSearchText(entry.en), entry);
    addToMap(index.normalizedEn, entry.normalizedEn, entry);
    for (const sense of entry.senses) {
      const type = effectiveSenseType(sense);
      if (type !== undefined) {
        addToMap(index.byType, type, entry);
      }
      addToMap(index.bySourceKind, sense.sourceKind, entry);
    }
  }

  indexStore.set(dict, index);
  return index;
}

export function getDictionaryIndex(dict: TermDictionary): DictionaryIndex {
  const existing = indexStore.get(dict);
  if (existing !== undefined) {
    return existing;
  }
  return buildDictionaryIndex(dict);
}

export function loadDictionary(dictionaryPath: string = termDictionaryPath): TermDictionary {
  const resolvedPath = path.resolve(dictionaryPath);
  const raw = fs.readFileSync(resolvedPath, 'utf8');
  const dict = JSON.parse(raw) as TermDictionary;
  buildDictionaryIndex(dict);
  return dict;
}
