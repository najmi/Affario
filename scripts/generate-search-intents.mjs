import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const data = JSON.parse(readFileSync(resolve(root, 'shared/search_intents.json'), 'utf8'));
const dartTarget = resolve(root, 'apps/user_app/lib/core/search/generated_search_intents.dart');
const tsTarget = resolve(root, 'backend/src/public-api/generated-search-intents.ts');
const dartStrings = (values, indent) => values.length === 0
  ? '[]'
  : `[\n${values.map((value) => `${indent}  ${JSON.stringify(value)},`).join('\n')}\n${indent}]`;
const dartList = data.categories.map((item) => `  SearchIntentDefinition(\n    key: ${JSON.stringify(item.key)},\n    slug: ${JSON.stringify(item.slug)},\n    forcing: ${dartStrings(item.forcing, '    ')},\n    expand: ${dartStrings(item.expand, '    ')},\n    contextual: ${dartStrings(item.contextual ?? [], '    ')},\n    nonForcing: ${dartStrings(item.nonForcing ?? [], '    ')},\n  ),`).join('\n');
const dartMultiCategory = Object.entries(data.backendOnly.multiCategory)
  .map(([alias, keys]) => `  ${JSON.stringify(alias)}: ${dartStrings(keys, '  ')},`)
  .join('\n');
const dart = `// GENERATED FROM shared/search_intents.json. DO NOT EDIT.\n\nclass SearchIntentDefinition {\n  const SearchIntentDefinition({\n    required this.key,\n    required this.slug,\n    required this.forcing,\n    required this.expand,\n    this.contextual = const [],\n    this.nonForcing = const [],\n  });\n\n  final String key;\n  final String slug;\n  final List<String> forcing;\n  final List<String> expand;\n  final List<String> contextual;\n  final List<String> nonForcing;\n}\n\nconst searchIntentDefinitions = <SearchIntentDefinition>[\n${dartList}\n];\n\nconst backendOnlyMultiCategoryAliases = <String, List<String>>{\n${dartMultiCategory}\n};\n`;
const ts = `// GENERATED FROM shared/search_intents.json. DO NOT EDIT.\nexport interface SearchIntentDefinition { key: string; slug: string; forcing: readonly string[]; expand: readonly string[]; contextual?: readonly string[]; nonForcing?: readonly string[]; }\nexport const searchIntentDefinitions: readonly SearchIntentDefinition[] = ${JSON.stringify(data.categories, null, 2)} as const;\nexport const backendOnlyMultiCategoryAliases: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(data.backendOnly.multiCategory, null, 2)} as const;\nexport const backendOnlyExactAliases: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(data.backendOnly.exactAliases, null, 2)} as const;\n`;
if (process.argv.includes('--check')) { if (readFileSync(dartTarget, 'utf8') !== dart || readFileSync(tsTarget, 'utf8') !== ts) process.exitCode = 1; } else { writeFileSync(dartTarget, dart); writeFileSync(tsTarget, ts); }
