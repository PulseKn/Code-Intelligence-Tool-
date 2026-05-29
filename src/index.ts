#!/usr/bin/env node
import { Command } from 'commander';
import { parseAndChunkFile } from './parser';
import { generateEmbedding } from './embedder';
import { VectorStore } from './vectorStore';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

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
    
    const store = new VectorStore(targetDir);
    store.clear(); // Re-index from scratch
    
    const files = getFilesRecursive(targetDir, ['.ts', '.js']);
    console.log(`\x1b[36mFound ${files.length} source files.\x1b[0m\n`);
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const relativePath = path.relative(targetDir, file);
      process.stdout.write(`\r\x1b[K⏳ Processing file ${i + 1}/${files.length}: ${relativePath}`);
      
      const chunks = await parseAndChunkFile(file);
      
      for (const chunk of chunks) {
        const embedding = await generateEmbedding(chunk.content);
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
    
    const store = new VectorStore(targetDir);
    const embedding = await generateEmbedding(query);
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

function getFilesRecursive(dir: string, extensions: string[]): string[] {
  let results: string[] = [];
  try {
    const list = fs.readdirSync(dir);
    list.forEach((file) => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      if (stat && stat.isDirectory()) {
        if (!filePath.includes('node_modules') && !filePath.includes('.git') && !filePath.includes('dist')) {
          results = results.concat(getFilesRecursive(filePath, extensions));
        }
      } else {
        if (extensions.some(ext => filePath.endsWith(ext))) {
          results.push(filePath);
        }
      }
    });
  } catch (e) {
    // ignore unreadable dirs
  }
  return results;
}
