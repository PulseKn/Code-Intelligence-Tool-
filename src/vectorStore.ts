import * as fs from 'fs';
import * as path from 'path';

export interface ChunkPayload {
  file_path: string;
  line_start: number;
  line_end: number;
  content: string;
  embedding: number[];
}

export interface SearchResult {
  file_path: string;
  line_start: number;
  line_end: number;
  content: string;
  score: number;
}

export class VectorStore {
  private chunks: ChunkPayload[] = [];
  private dbPath: string;

  constructor(projectDir: string) {
    this.dbPath = path.join(projectDir, '.code-intel-db.json');
    this.load();
  }

  private load() {
    if (fs.existsSync(this.dbPath)) {
      try {
        const data = fs.readFileSync(this.dbPath, 'utf8');
        this.chunks = JSON.parse(data);
      } catch (e) {
        console.warn('\x1b[33mWarning: Could not read existing vector database. Starting fresh.\x1b[0m');
        this.chunks = [];
      }
    }
  }

  public save() {
    fs.writeFileSync(this.dbPath, JSON.stringify(this.chunks), 'utf8');
  }

  public add(chunk: ChunkPayload) {
    this.chunks.push(chunk);
  }

  public clear() {
    this.chunks = [];
    this.save();
  }

  public search(queryEmbedding: number[], topK: number = 5): SearchResult[] {
    const results: SearchResult[] = this.chunks.map(chunk => ({
      file_path: chunk.file_path,
      line_start: chunk.line_start,
      line_end: chunk.line_end,
      content: chunk.content,
      score: this.cosineSimilarity(queryEmbedding, chunk.embedding),
    }));

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }

  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}
