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
export declare class VectorStore {
    private chunks;
    private dbPath;
    constructor(projectDir: string);
    private load;
    save(): void;
    add(chunk: ChunkPayload): void;
    clear(): void;
    search(queryEmbedding: number[], topK?: number): SearchResult[];
    private cosineSimilarity;
}
//# sourceMappingURL=vectorStore.d.ts.map