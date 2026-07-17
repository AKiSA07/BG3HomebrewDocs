import { loadDictionary } from './search/dictionary.js';
import { getPreferredTranslation, searchTerms } from './search/query.js';
import type { MatchMode, SearchQuery, SearchResult, TermSense, TranslationVariant } from './types.js';

interface CliArgs {
  text?: string;
  mode: MatchMode;
  type?: string;
  tooltip?: string;
  sourceKind?: 'lstag' | 'title';
  limit: number;
  includeUntranslated: boolean;
  includeSuspicious: boolean;
  includeConflicts: boolean;
  json: boolean;
  dictionaryPath?: string;
  help: boolean;
}

function printHelp(): void {
  console.log(`BG3 术语字典检索

Usage:
  tsx src/search-cli.ts --text <term> [--mode exact|contains|fuzzy] [--type Spell] [--json]

Options:
  --text <text>             查询英文术语
  --mode <mode>             exact(默认)、contains、fuzzy
                            fuzzy 当前只是 contains + 大小写/空白归一化别名,不是编辑距离
  --type <type>             sense 级 Type 过滤;无 Type 但有 Tooltip 的 LSTag 可用 Tooltip
  --tooltip <tooltip>       sense 级 Tooltip 过滤
  --source-kind <kind>      lstag 或 title
  --limit <n>               默认 20
  --include-untranslated    包含未翻译/英文原文译法;默认 false
  --include-suspicious      包含占位符/LSTag 数量可疑 sense;默认 false
  --exclude-conflicts       排除冲突 sense;默认包含冲突
  --json                    输出 JSON
  --dict <path>             指定 term-dictionary.json 路径
  --help                    显示帮助`);
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {
    mode: 'exact',
    limit: 20,
    includeUntranslated: false,
    includeSuspicious: false,
    includeConflicts: true,
    json: false,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];
    switch (arg) {
      case '--text':
        args.text = next;
        index += 1;
        break;
      case '--mode':
        if (next !== 'exact' && next !== 'contains' && next !== 'fuzzy') {
          throw new Error(`Unsupported --mode: ${next}`);
        }
        args.mode = next;
        index += 1;
        break;
      case '--type':
        args.type = next;
        index += 1;
        break;
      case '--tooltip':
        args.tooltip = next;
        index += 1;
        break;
      case '--source-kind':
        if (next !== 'lstag' && next !== 'title') {
          throw new Error(`Unsupported --source-kind: ${next}`);
        }
        args.sourceKind = next;
        index += 1;
        break;
      case '--limit':
        args.limit = Number.parseInt(next ?? '', 10);
        if (!Number.isFinite(args.limit) || args.limit <= 0) {
          throw new Error(`Invalid --limit: ${next}`);
        }
        index += 1;
        break;
      case '--include-untranslated':
        args.includeUntranslated = true;
        break;
      case '--include-suspicious':
        args.includeSuspicious = true;
        break;
      case '--exclude-conflicts':
        args.includeConflicts = false;
        break;
      case '--json':
        args.json = true;
        break;
      case '--dict':
        args.dictionaryPath = next;
        index += 1;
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

function uniqueVariants(sense: TermSense): TranslationVariant[] {
  return sense.translations;
}

function flagsForSense(sense: TermSense): string[] {
  const flags: string[] = [];
  if (sense.flags.hasConflict) {
    flags.push('conflict');
  }
  if (sense.flags.hasUntranslated || sense.translations.some((variant) => variant.flags.untranslated)) {
    flags.push('untranslated');
  }
  if (sense.flags.hasSuspiciousData || sense.translations.some((variant) => variant.flags.placeholderMismatch || variant.flags.lstagCountMismatch)) {
    flags.push('placeholder/lstag-mismatch');
  }
  return flags;
}

function sourceSummary(sense: TermSense): string {
  const sources = sense.sources.map((source) => `${source.module}:${source.contentuid}`);
  const preview = sources.slice(0, 5).join(', ');
  return `${sources.length}${preview.length > 0 ? ` (${preview}${sources.length > 5 ? ', ...' : ''})` : ''}`;
}

function renderText(results: SearchResult[]): string {
  if (results.length === 0) {
    return 'No results.';
  }
  const lines: string[] = [];
  results.forEach((result, resultIndex) => {
    const preferred = getPreferredTranslation(result.entry, {
      includeUntranslated: true,
      includeSuspicious: true,
    });
    lines.push(`${resultIndex + 1}. EN: ${result.entry.en}`);
    lines.push(`   matchedBy: ${result.matchedBy}; score: ${result.score}`);
    lines.push(`   preferredCn: ${preferred ?? '(none)'}`);
    for (const sense of result.matchedSenses) {
      lines.push(`   - sense: sourceKind=${sense.sourceKind}; type=${sense.type ?? (sense.tooltip !== undefined ? 'Tooltip' : '')}; tooltip=${sense.tooltip ?? ''}`);
      lines.push(`     preferredCn: ${sense.preferredCn ?? '(none)'}`);
      lines.push(`     variants: ${uniqueVariants(sense).map((variant) => `${variant.cn} x${variant.count}`).join('; ')}`);
      lines.push(`     sources: ${sourceSummary(sense)}`);
      lines.push(`     flags: ${flagsForSense(sense).join(', ') || 'none'}`);
    }
  });
  return lines.join('\n');
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    process.exit(0);
  }
  if (args.text === undefined || args.text.length === 0) {
    throw new Error('--text is required');
  }
  const dict = loadDictionary(args.dictionaryPath);
  const query: SearchQuery = {
    text: args.text,
    mode: args.mode,
    type: args.type,
    tooltip: args.tooltip,
    sourceKind: args.sourceKind,
    includeUntranslated: args.includeUntranslated,
    includeSuspicious: args.includeSuspicious,
    includeConflicts: args.includeConflicts,
    limit: args.limit,
  };
  const results = searchTerms(dict, query);
  if (args.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log(renderText(results));
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error('Run with --help for usage.');
  process.exit(1);
}
