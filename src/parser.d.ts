export interface Chunk {
    content: string;
    startPosition: {
        row: number;
        column: number;
    };
    endPosition: {
        row: number;
        column: number;
    };
    type: string;
}
export declare function initParser(): Promise<void>;
export declare function parseAndChunkFile(filePath: string): Promise<Chunk[]>;
//# sourceMappingURL=parser.d.ts.map