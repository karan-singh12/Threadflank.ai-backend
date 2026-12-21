// {{variable}} interpolation for email and prompt templates.
// Unknown placeholders stay as-is so typos show up in previews
export function renderTemplate(source: string, variables: Record<string, unknown> = {}): string {
  return source.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (match, key) => {
    const value = variables[key];
    return value === undefined || value === null ? match : String(value);
  });
}

// Variable names used in a template, in order of first appearance
export function extractTemplateVariables(source: string): string[] {
  const matches = source.matchAll(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g);
  const seen = new Set<string>();
  for (const m of matches) seen.add(m[1]);
  return Array.from(seen);
}
