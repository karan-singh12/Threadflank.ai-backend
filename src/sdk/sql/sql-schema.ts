// What the text-to-SQL agent may see: brand catalog, engagement counters and AI telemetry.
// Nothing that identifies a person, so no question can reach personal data

// Queries naming any other table are refused before they reach the database
export const SQL_TABLE_ALLOWLIST = [
  'Brand',
  'BrandProduct',
  'BrandProductVariant',
  'BrandProductLike',
  'BrandFollow',
  'BrandPost',
  'BrandPostLike',
  'BrandDrop',
  'BrandEvent',
  'BrandVideo',
  'BrandReel',
  'BrandReelShot',
  'DiscoverCategory',
  'CreditPack',
  'AiRequestLog',
  'TryOnEval',
  'StudioBackground',
] as const;

export type AllowedTable = (typeof SQL_TABLE_ALLOWLIST)[number];

// Refused even inside allowed tables: credentials, contact details, tax numbers and ids that
// tie rows to a person. Questions about people are out of scope by design
export const SENSITIVE_COLUMN_PATTERNS: RegExp[] = [
  /password/i,
  /token/i,
  /secret/i,
  /api[_]?key/i,
  /widget[_]?key/i,
  /\botp\b/i,
  /email/i,
  /phone/i,
  /gstin/i,
  /\bip\b|ipaddress/i,
  /^userid$/i,
  /^requestedby$/i,
  /adminid$/i,
];

// Max rows per answer, also the default LIMIT
export const SQL_DEFAULT_LIMIT = 50;
export const SQL_MAX_LIMIT = 200;
// A question that takes longer than this shouldn't be asked
export const SQL_STATEMENT_TIMEOUT_MS = 5_000;

export function isSensitiveColumn(column: string): boolean {
  return SENSITIVE_COLUMN_PATTERNS.some((p) => p.test(column));
}

export function isAllowedTable(table: string): boolean {
  return (SQL_TABLE_ALLOWLIST as readonly string[]).includes(table);
}

export interface ColumnInfo {
  table: string;
  column: string;
  dataType: string;
}

// Lists only what the model may use, so a refused query is usually a model mistake
export function schemaPrompt(columns: ColumnInfo[]): string {
  const byTable = new Map<string, string[]>();
  for (const c of columns) {
    if (!isAllowedTable(c.table) || isSensitiveColumn(c.column)) continue;
    const list = byTable.get(c.table) ?? [];
    list.push(`${c.column} ${c.dataType}`);
    byTable.set(c.table, list);
  }

  const tables = [...byTable.entries()].map(([table, cols]) => `"${table}"(${cols.join(', ')})`);
  return tables.join('\n');
}

// The guard enforces every rule again after generation
export function sqlSystemPrompt(schema: string): string {
  return [
    'You write PostgreSQL SELECT queries for a fashion marketplace, and nothing else.',
    '',
    'Schema (every table and column you may use):',
    schema,
    '',
    'Rules:',
    '1. One statement only, starting with SELECT or WITH. Never INSERT, UPDATE, DELETE, or any DDL.',
    '2. Table and column names are case-sensitive and must be double-quoted: "BrandProduct"."createdAt".',
    '3. Use only the tables and columns listed above. If the question needs anything else, answer with the single word: UNANSWERABLE.',
    `4. Always end with a LIMIT of ${SQL_MAX_LIMIT} or less. Aggregates still need one.`,
    '5. No comments, no semicolons, no CTE that writes.',
    '',
    'Reply with the SQL in a ```sql fenced block and nothing else.',
  ].join('\n');
}
