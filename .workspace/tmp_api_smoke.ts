import { loadDictionary, lookupExact, getPreferredTranslation } from './src/index.js';

const dict = loadDictionary();
const entry = lookupExact(dict, 'Flamebreak', { type: 'Spell' });
if (entry === undefined) {
  throw new Error('Flamebreak not found');
}
const preferred = getPreferredTranslation(entry, { type: 'Spell' });
if (preferred !== '火焰爆裂') {
  throw new Error(`Unexpected preferred translation: ${preferred}`);
}
console.log(`${entry.en} => ${preferred}`);
