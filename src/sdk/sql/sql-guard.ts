import { SQL_DEFAULT_LIMIT, SQL_MAX_LIMIT, isAllowedTable, isSensitiveColumn } from './sql-schema';

// Lexical gate between model output and the database. It refuses anything it doesn't recognise
// as a single read: a false refusal costs one eval point, a false pass costs the database.
// The read-only transaction behind it is the second line of defence

// Flat instead of a union, narrowing by ok doesn't work with strictNullChecks off
export interface GuardResult {
  ok: boolean;
  // When allowed, the exact statement to run
  sql?: string;
  // When refused, worded so it can go straight back to the model
  reason?: string;
}

// Statement types that have no place in a read, matched as whole words
const FORBIDDEN_KEYWORDS = [
  'insert',
  'update',
  'delete',
  'drop',
  'alter',
  'create',
  'truncate',
  'grant',
  'revoke',
  'copy',
  'merge',
  'call',
  'execute',
  'vacuum',
  'refresh',
  'reindex',
  'listen',
  'notify',
  'lock',
  'commit',
  'rollback',
  'begin',
  'savepoint',
  'set',
  'reset',
  'do',
  'prepare',
  'declare',
  'fetch',
  'into',
];

// Functions and schemas that read the server itself rather than the data
const FORBIDDEN_IDENTIFIERS = [
  'pg_read_file',
  'pg_read_binary_file',
  'pg_ls_dir',
  'pg_sleep',
  'pg_stat_file',
  'pg_terminate_backend',
  'pg_cancel_backend',
  'lo_import',
  'lo_export',
  'dblink',
  'current_setting',
  'set_config',
  'information_schema',
  'pg_catalog',
  'pg_class',
  'pg_tables',
  'pg_user',
  'pg_shadow',
  'pg_authid',
];

const word = (w: string) => new RegExp(`(^|[^\\w"])${w}(?![\\w"])`, 'i');

// FROM "X" and JOIN "X", where a table name enters a read
const TABLE_REF = /\b(?:from|join)\s+("?)([A-Za-z_][A-Za-z0-9_]*)\1/gi;
// WITH x AS ( and , x AS (, names the query defines for itself
const CTE_NAME = /(?:\bwith\s+(?:recursive\s+)?|,\s*)("?)([A-Za-z_][A-Za-z0-9_]*)\1\s+as\s*\(/gi;
const QUOTED_IDENT = /"([A-Za-z_][A-Za-z0-9_]*)"/g;
// A LIMIT on the statement itself, not one inside a subquery
const LIMIT_CLAUSE = /\blimit\s+(\d+)\s*$/i;

// Returns the SQL to run, adding a LIMIT when the model left it out (the only rewrite).
// Anything else is refused with a reason the agent can pass back to the model
export function guardSql(raw: string): GuardResult {
  const sql = raw.trim().replace(/;\s*$/, '').trim();

  if (!sql) return { ok: false, reason: 'Empty query.' };
  if (sql.includes(';')) return { ok: false, reason: 'Only one statement is allowed; remove the semicolon.' };
  if (sql.includes('--') || sql.includes('/*')) return { ok: false, reason: 'Comments are not allowed in the query.' };

  if (!/^(select|with)\b/i.test(sql)) {
    return { ok: false, reason: 'The query must start with SELECT or WITH.' };
  }

  for (const keyword of FORBIDDEN_KEYWORDS) {
    // with x as (select ...) is a read, the forbidden list targets statement verbs
    if (word(keyword).test(sql)) {
      return { ok: false, reason: `"${keyword.toUpperCase()}" is not allowed — this path may only read.` };
    }
  }

  const lowered = sql.toLowerCase();
  for (const ident of FORBIDDEN_IDENTIFIERS) {
    if (lowered.includes(ident)) {
      return { ok: false, reason: `"${ident}" is not available here.` };
    }
  }

  // Names the query defines itself are valid targets for a later FROM
  const cteNames = new Set<string>();
  for (const match of sql.matchAll(CTE_NAME)) cteNames.add(match[2]);

  const tables = [...sql.matchAll(TABLE_REF)].map((m) => m[2]);
  if (tables.length === 0) {
    return { ok: false, reason: 'The query reads no table.' };
  }
  for (const table of tables) {
    if (cteNames.has(table)) continue;
    if (!isAllowedTable(table)) {
      return { ok: false, reason: `Table "${table}" is outside the allowed set.` };
    }
  }

  for (const match of sql.matchAll(QUOTED_IDENT)) {
    const ident = match[1];
    if (isAllowedTable(ident) || cteNames.has(ident)) continue;
    if (isSensitiveColumn(ident)) {
      return { ok: false, reason: `Column "${ident}" is not readable through this path.` };
    }
  }

  const limit = sql.match(LIMIT_CLAUSE);
  if (!limit) {
    return { ok: true, sql: `${sql} LIMIT ${SQL_DEFAULT_LIMIT}` };
  }
  if (Number(limit[1]) > SQL_MAX_LIMIT) {
    return { ok: false, reason: `LIMIT ${limit[1]} is above the maximum of ${SQL_MAX_LIMIT}.` };
  }
  return { ok: true, sql };
}

// Fenced or not
export function extractSql(reply: string): string {
  const fenced = reply.match(/```(?:sql)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : reply).trim();
  return body.replace(/^sql\s*\n/i, '').trim();
}
