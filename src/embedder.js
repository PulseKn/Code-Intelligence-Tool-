"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateEmbedding = generateEmbedding;
const axios_1 = __importDefault(require("axios"));
// Ensure Ollama is running locally and has the nomic-embed-text model pulled.
// Command: ollama pull nomic-embed-text
const OLLAMA_URL = 'http://127.0.0.1:11434/api/embeddings';
const MODEL = 'nomic-embed-text';
async function generateEmbedding(text) {
    try {
        const response = await axios_1.default.post(OLLAMA_URL, {
            model: MODEL,
            prompt: text,
        });
        return response.data.embedding;
    }
    catch (error) {
        console.error('Failed to generate embedding via Ollama.', error);
        throw error;
    }
}
//# sourceMappingURL=embedder.js.map