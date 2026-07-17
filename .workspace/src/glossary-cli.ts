import fs from 'node:fs';
import path from 'node:path';
import { loadDictionary } from './search/dictionary.js';
import { buildGlossaryForDocWithStats, type GlossaryEntry, type GlossarySenseEntry } from './glossary/build.js';

interface CliArgs {
  doc?: string;
  dict?: string;
  json: boolean;
  minLen?: number;
  help: boolean;
}

function printHelp(): void {
  console.log(`Usage: tsx src/glossary-cli.ts --doc <path> [--dict <path>] [--min-len <n>] [--json]\n\nOptions:\n  --doc <path>     Markdown document path. Required.\n  --dict <path>    Dictionary JSON path. Defaults to data/term-dictionary.json.\n  --min-len <n>    Minimum pure-letter English term length. Default: 3.\n  --json           Output JSON instead of a markdown table.\n  --help           Show this help.`);
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { json: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    switch (arg) {
      case '--doc':
        args.doc = argv[++index];
        break;
      case '--dict':
        args.dict = argv[++index];
        break;
      case '--min-len': {
        const value = Number.parseInt(argv[++index] ?? '', 10);
        if (!Number.isFinite(value) || value < 0) {
          throw new Error('--min-len must be a non-negative integer');
        }
        args.minLen = value;
        break;
      }
      case '--json':
        args.json = true;
        break;
      case '--help':
      case '-h':
        args.help = true;
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return args;
}

function requiredValue(value: string | undefined, message: string): string {
  if (value === undefined || value.length === 0) {
    throw new Error(message);
  }
  return value;
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function formatSense(sense: GlossarySenseEntry): string {
  const parts: string[] = [];
  if (sense.type !== undefined) {
    parts.push(sense.type);
  }
  if (sense.tooltip !== undefined) {
    parts.push(sense.tooltip);
  }
  const label = parts.length > 0 ? parts.join('/') : 'no type';
  return `${label} → ${sense.preferredCn ?? ''}`;
}

function formatRemark(entry: GlossaryEntry): string {
  const occurrenceText = `occurrences: ${entry.occurrences}`;
  if (!entry.ambiguous) {
    return occurrenceText;
  }
  return `ambiguous; ${entry.senses.map(formatSense).join('; ')}; ${occurrenceText}`;
}

function formatMarkdown(entries: GlossaryEntry[]): string {
  const lines = ['| EN | 中文 | 备注 |', '|---|---|---|'];
  for (const entry of entries) {
    lines.push(`| ${escapeMarkdownCell(entry.en)} | ${escapeMarkdownCell(entry.preferredCn ?? '（歧义）')} | ${escapeMarkdownCell(formatRemark(entry))} |`);
  }
  return lines.join('\n');
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const docPath = path.resolve(requiredValue(args.doc, '--doc <path> is required'));
  const dictPath = args.dict === undefined ? undefined : path.resolve(args.dict);
  const docText = fs.readFileSync(docPath, 'utf8');
  const dict = dictPath === undefined ? loadDictionary() : loadDictionary(dictPath);
  const result = buildGlossaryForDocWithStats(dict, docText, { minLen: args.minLen });

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(formatMarkdown(result.entries));
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
