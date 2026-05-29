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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initParser = initParser;
exports.parseAndChunkFile = parseAndChunkFile;
const web_tree_sitter_1 = __importDefault(require("web-tree-sitter"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const https = __importStar(require("https"));
let parser = null;
// Tree-sitter WASM for Typescript
const WASM_URL = 'https://github.com/tree-sitter/tree-sitter-typescript/releases/download/v0.20.5/tree-sitter-typescript.wasm';
async function downloadWasm(dest) {
    return new Promise((resolve, reject) => {
        console.log('\x1b[36m⬇️  Downloading TypeScript WASM parser (this only happens once)...\x1b[0m');
        const file = fs.createWriteStream(dest);
        const request = (url) => {
            https.get(url, (response) => {
                if (response.statusCode === 301 || response.statusCode === 302) {
                    if (response.headers.location) {
                        request(response.headers.location);
                    }
                    else {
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
                fs.unlink(dest, () => { });
                reject(err);
            });
        };
        request(WASM_URL);
    });
}
async function initParser() {
    if (parser)
        return;
    await web_tree_sitter_1.default.init();
    parser = new web_tree_sitter_1.default();
    try {
        const wasmPath = path.resolve(__dirname, 'tree-sitter-typescript.wasm');
        if (!fs.existsSync(wasmPath)) {
            await downloadWasm(wasmPath);
        }
        const lang = await web_tree_sitter_1.default.Language.load(wasmPath);
        parser.setLanguage(lang);
    }
    catch (e) {
        console.error("\x1b[31m❌ Error loading WASM parser:\x1b[0m", e);
    }
}
async function parseAndChunkFile(filePath) {
    await initParser();
    if (!parser)
        return [];
    const sourceCode = fs.readFileSync(filePath, 'utf8');
    let tree;
    try {
        tree = parser.parse(sourceCode);
    }
    catch (e) {
        return [];
    }
    const chunks = [];
    function traverse(node) {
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
        }
        else {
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
//# sourceMappingURL=parser.js.map