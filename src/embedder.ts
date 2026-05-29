import axios from 'axios';

// Ensure Ollama is running locally and has the nomic-embed-text model pulled.
// Command: ollama pull nomic-embed-text
const OLLAMA_URL = 'http://127.0.0.1:11434/api/embeddings';
const MODEL = 'nomic-embed-text';

export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await axios.post(OLLAMA_URL, {
      model: MODEL,
      prompt: text,
    });
    return response.data.embedding;
  } catch (error) {
    console.error('Failed to generate embedding via Ollama.', error);
    throw error;
  }
}
