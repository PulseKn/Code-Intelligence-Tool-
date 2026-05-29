import Parser = require('web-tree-sitter');
import * as fs from 'fs';
import * as path from 'path';
import * as https from 'https';

export interface Chunk {
  content: string;
  startPosition: { row: number; column: number };
  endPosition: { row: number; column: number };
  type: string;
}

let parser: any = null;

const WASM_URL = 'https://github.com/tree-sitter/tree-sitter-typescript/releases/download/v0.20.5/tree-sitter-typescript.wasm';

async function downloadWasm(dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    console.log('\x1b[36m⬇️  Downloading TypeScript WASM parser (this only happens once)...\x1b[0m');
    const file = fs.createWriteStream(dest);
    
    const request = (url: string) => {
        https.get(url, (response) => {
            if (response.statusCode === 301 || response.statusCode === 302) {
                if (response.headers.location) {
                    request(response.headers.location);
                } else {
                    reject(new Error("Redirect missing location header"));
                }
                return;
            }
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log('\x1b[32m✅  Parser downloaded successfully.\x1b[0m');
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => {});
            reject(err);
        });
    };
    request(WASM_URL);
  });
}

export async function initParser() {
  if (parser) return;
  await Parser.init();
  parser = new Parser();
  
  try {
    const wasmPath = path.resolve(__dirname, 'tree-sitter-typescript.wasm');
    if (!fs.existsSync(wasmPath)) {
      await downloadWasm(wasmPath);
    }
    
    const lang = await Parser.Language.load(wasmPath);
    parser.setLanguage(lang);
  } catch (e) {
    console.error("\x1b[31m❌ Error loading WASM parser:\x1b[0m", e);
  }
}

export async function parseAndChunkFile(filePath: string): Promise<Chunk[]> {
  await initParser();
  if (!parser) return [];

  const sourceCode = fs.readFileSync(filePath, 'utf8');
  let tree;
  try {
    tree = parser.parse(sourceCode);
  } catch(e) {
    return []; 
  }
  
  const chunks: Chunk[] = [];
  
  function traverse(node: any) {
    const chunkableTypes = [
      'function_declaration',
      'class_declaration',
      'method_definition',
      'arrow_function'
    ];
    
    if (chunkableTypes.includes(node.type)) {
      chunks.push({
        content: node.text,
        startPosition: node.startPosition,
        endPosition: node.endPosition,
        type: node.type,
      });
    } else {
      for (const child of node.children) {
        traverse(child);
      }
    }
  }

  traverse(tree.rootNode);
  
  if (chunks.length === 0 && sourceCode.trim().length > 0) {
      chunks.push({
          content: sourceCode,
          startPosition: tree.rootNode.startPosition,
          endPosition: tree.rootNode.endPosition,
          type: 'file',
      });
  }
  
  return chunks;
}
