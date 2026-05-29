#!/usr/bin/env node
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
const commander_1 = require("commander");
const parser_1 = require("./parser");
const embedder_1 = require("./embedder");
const vectorStore_1 = require("./vectorStore");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const program = new commander_1.Command();
program
    .name('code-intel')
    .description('Unified Semantic Code Intelligence CLI')
    .version('2.0.0');
program
    .command('index')
    .description('Index a directory of source code')
    .argument('<dir>', 'Directory to index')
    .action(async (dir) => {
    const targetDir = path.resolve(process.cwd(), dir);
    console.log(`\x1b[34m[Code Intel]\x1b[0m Indexing directory: \x1b[33m${targetDir}\x1b[0m`);
    const store = new vectorStore_1.VectorStore(targetDir);
    store.clear(); // Re-index from scratch
    const files = getFilesRecursive(targetDir, ['.ts', '.js']);
    console.log(`\x1b[36mFound ${files.length} source files.\x1b[0m\n`);
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const relativePath = path.relative(targetDir, file);
        process.stdout.write(`\r\x1b[K⏳ Processing file ${i + 1}/${files.length}: ${relativePath}`);
        const chunks = await (0, parser_1.parseAndChunkFile)(file);
        for (const chunk of chunks) {
            const embedding = await (0, embedder_1.generateEmbedding)(chunk.content);
            store.add({
                file_path: file,
                line_start: chunk.startPosition.row + 1,
                line_end: chunk.endPosition.row + 1,
                content: chunk.content,
                embedding,
            });
        }
    }
    store.save();
    console.log(`\n\x1b[32m✅ Indexing complete! Saved to .code-intel-db.json\x1b[0m`);
});
program
    .command('search')
    .description('Semantic search using natural language')
    .argument('<query>', 'Natural language query')
    .option('-d, --dir <dir>', 'Project directory to search in', '.')
    .action(async (query, options) => {
    const targetDir = path.resolve(process.cwd(), options.dir);
    console.log(`\x1b[34m[Code Intel]\x1b[0m Searching in \x1b[33m${targetDir}\x1b[0m for: "\x1b[35m${query}\x1b[0m"...\n`);
    const store = new vectorStore_1.VectorStore(targetDir);
    const embedding = await (0, embedder_1.generateEmbedding)(query);
    const results = store.search(embedding, 5);
    if (results.length === 0) {
        console.log('\x1b[31mNo results found. Did you index the project first?\x1b[0m');
        return;
    }
    results.forEach((res, i) => {
        const relPath = path.relative(targetDir, res.file_path);
        console.log(`\x1b[32m--- Result ${i + 1} (Match Score: ${(res.score * 100).toFixed(1)}%) ---\x1b[0m`);
        console.log(`\x1b[36mFile:\x1b[0m ${relPath}:${res.line_start}-${res.line_end}`);
        console.log('\x1b[90m---------------------------------------------------\x1b[0m');
        const snippet = res.content.substring(0, 500);
        console.log(`\x1b[37m${snippet}${res.content.length > 500 ? '\n...[truncated]' : ''}\x1b[0m\n`);
    });
});
program.parse();
function getFilesRecursive(dir, extensions) {
    let results = [];
    try {
        const list = fs.readdirSync(dir);
        list.forEach((file) => {
            const filePath = path.join(dir, file);
            const stat = fs.statSync(filePath);
            if (stat && stat.isDirectory()) {
                if (!filePath.includes('node_modules') && !filePath.includes('.git') && !filePath.includes('dist')) {
                    results = results.concat(getFilesRecursive(filePath, extensions));
                }
            }
            else {
                if (extensions.some(ext => filePath.endsWith(ext))) {
                    results.push(filePath);
                }
            }
        });
    }
    catch (e) {
        // ignore unreadable dirs
    }
    return results;
}
//# sourceMappingURL=index.js.map