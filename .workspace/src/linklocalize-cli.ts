import fs from 'node:fs';
import path from 'node:path';
import { loadLinkMap, localizeLinks, type LocalizeLinksResult } from './links/localize.js';

interface CliArgs {
  file?: string;
  dir?: string;
  dryRun: boolean;
  inPlace: boolean;
  help: boolean;
}

interface ProcessResult extends LocalizeLinksResult {
  file: string;
}

function printHelp(): void {
  console.log(`Usage: tsx src/linklocalize-cli.ts (--file <path> | --dir <path>) [--dry-run | --in-place]\n\nOptions:\n  --file <path>   Process one markdown file.\n  --dir <path>    Process all .md files in a directory recursively.\n  --dry-run       Report only; do not write files. This is the default.\n  --in-place      Write localized links back to files.\n  --help          Show this help.`);
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { dryRun: true, inPlace: false, help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    switch (arg) {
      case '--file':
        args.file = argv[++index];
        break;
      case '--dir':
        args.dir = argv[++index];
        break;
      case '--dry-run':
        args.dryRun = true;
        args.inPlace = false;
        break;
      case '--in-place':
        args.inPlace = true;
        args.dryRun = false;
        break;
      case '--help':
      case '-h':
        args.help = true;
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (args.file !== undefined && args.dir !== undefined) {
    throw new Error('Use only one of --file or --dir');
  }
  if (args.file === undefined && args.dir === undefined && !args.help) {
    throw new Error('One of --file or --dir is required');
  }

  return args;
}

function requireValue(value: string | undefined, option: string): string {
  if (value === undefined || value.length === 0) {
    throw new Error(`${option} requires a path`);
  }
  return value;
}

function collectMarkdownFiles(dirPath: string): string[] {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const entryPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMarkdownFiles(entryPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      files.push(entryPath);
    }
  }

  return files.sort((left, right) => left.localeCompare(right));
}

function processFile(filePath: string, write: boolean): ProcessResult {
  const markdown = fs.readFileSync(filePath, 'utf8');
  const result = localizeLinks(markdown, loadLinkMap());
  if (write && result.text !== markdown) {
    fs.writeFileSync(filePath, result.text, 'utf8');
  }
  return { file: filePath, ...result };
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  const files = args.file !== undefined
    ? [path.resolve(requireValue(args.file, '--file'))]
    : collectMarkdownFiles(path.resolve(requireValue(args.dir, '--dir')));

  const results = files.map((file) => processFile(file, args.inPlace));
  const totalRewritten = results.reduce((sum, result) => sum + result.rewritten, 0);
  const totalKept = results.reduce((sum, result) => sum + result.kept, 0);

  for (const result of results) {
    console.log(`${args.inPlace ? 'updated' : 'dry-run'} ${path.relative(process.cwd(), result.file)}: rewritten=${result.rewritten}, kept=${result.kept}`);
  }
  console.log(`summary: files=${results.length}, rewritten=${totalRewritten}, kept=${totalKept}, mode=${args.inPlace ? 'in-place' : 'dry-run'}`);
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
