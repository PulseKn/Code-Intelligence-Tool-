"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.VectorStore = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class VectorStore {
    chunks = [];
    dbPath;
    constructor(projectDir) {
        this.dbPath = path.join(projectDir, '.code-intel-db.json');
        this.load();
    }
    load() {
        if (fs.existsSync(this.dbPath)) {
            try {
                const data = fs.readFileSync(this.dbPath, 'utf8');
                this.chunks = JSON.parse(data);
            }
            catch (e) {
                console.warn('\x1b[33mWarning: Could not read existing vector database. Starting fresh.\x1b[0m');
                this.chunks = [];
            }
        }
    }
    save() {
        fs.writeFileSync(this.dbPath, JSON.stringify(this.chunks), 'utf8');
    }
    add(chunk) {
        this.chunks.push(chunk);
    }
    clear() {
        this.chunks = [];
        this.save();
    }
    search(queryEmbedding, topK = 5) {
        const results = this.chunks.map(chunk => ({
            file_path: chunk.file_path,
            line_start: chunk.line_start,
            line_end: chunk.line_end,
            content: chunk.content,
            score: this.cosineSimilarity(queryEmbedding, chunk.embedding),
        }));
        results.sort((a, b) => b.score - a.score);
        return results.slice(0, topK);
    }
    cosineSimilarity(vecA, vecB) {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;
        for (let i = 0; i < vecA.length; i++) {
            dotProduct += vecA[i] * vecB[i];
            normA += vecA[i] * vecA[i];
            normB += vecB[i] * vecB[i];
        }
        if (normA === 0 || normB === 0)
            return 0;
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}
exports.VectorStore = VectorStore;
//# sourceMappingURL=vectorStore.js.map