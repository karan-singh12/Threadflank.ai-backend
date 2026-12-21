// Callers build these from their own data, so the RAG pipeline never depends on a feature module
export interface RagDocument {
  sourceType: string; // e.g. "content-block", "brand"
  sourceId: string;
  text: string;
  metadata?: Record<string, unknown>;
}

export function vectorIdFor(doc: RagDocument, chunkIndex: number): string {
  return `${vectorPrefixFor(doc.sourceType, doc.sourceId)}${chunkIndex}`;
}

// Shared id prefix of every chunk of one document
export function vectorPrefixFor(sourceType: string, sourceId: string): string {
  return `${sourceType}:${sourceId}:`;
}
