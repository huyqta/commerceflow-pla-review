// Render Mermaid sources to SVG and embed them while retaining editable sources.
import { readdirSync, readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const root = new URL('.', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const imageDir = join(root, 'images');
const sourceDir = join(imageDir, 'sources');
mkdirSync(sourceDir, { recursive: true });
const docs = readdirSync(root).filter(name => /^\d\d-.*\.md$/.test(name));
const mode = process.argv[2];
for (const doc of docs) {
  const path = join(root, doc);
  const content = readFileSync(path, 'utf8');
  let count = 0;
  const updated = content.replace(/```mermaid\r?\n([\s\S]*?)\r?\n```/g, (block, source) => {
    count++;
    const name = `${basename(doc, '.md')}-${String(count).padStart(2, '0')}`;
    const sourcePath = join(sourceDir, `${name}.mmd`);
    const imagePath = join(imageDir, `${name}.svg`);
    if (mode === 'extract') writeFileSync(sourcePath, `${source}\n`);
    if (mode === 'embed') {
      if (!existsSync(imagePath)) throw new Error(`Missing diagram: ${imagePath}`);
      return `![Sơ đồ ${count} — ${basename(doc, '.md')}](images/${name}.svg)\n\n<details>\n<summary>Mã Mermaid để chỉnh sửa</summary>\n\n${block}\n\n</details>`;
    }
    return block;
  });
  if (mode === 'embed') writeFileSync(path, updated);
  console.log(`${doc}: ${count} diagrams`);
}
