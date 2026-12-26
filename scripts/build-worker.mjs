import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const types = { '.mjs':'text/javascript', '.gz':'application/octet-stream', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const assets = {};
for (const file of await fs.readdir('dist', { recursive: true })) {
  const type = types[path.extname(file)];
  if (!type || file.startsWith('assets/aistudio/')) continue;
  const bytes = await fs.readFile(path.join('dist', file));
  const contentType = type + '; charset=utf-8';
  assets['/' + file] = bytes.length > 1024
    ? { type: contentType, gzip: gzipSync(bytes).toString('base64') }
    : { type: contentType, text: bytes.toString('utf8') };
}
for(const [name,file] of Object.entries({"ocr.js":"tesseract.js/dist/worker.min.js","core.js":"tesseract.js-core/tesseract-core-lstm.wasm.js","pdf.js":"pdfjs-dist/build/pdf.worker.min.mjs",...Object.fromEntries(["eng","tur"].map(l=>[l+".traineddata.gz","@tesseract.js-data/"+l+"/4.0.0_best_int/"+l+".traineddata.gz"]))})){assets["/"+name]={type:name.endsWith(".js")?"text/javascript":"application/octet-stream",gzip:gzipSync(await fs.readFile("node_modules/"+file)).toString("base64")}}
await build({
  entryPoints: ['worker/index.ts'],
  outfile: 'dist/server/index.js',
  platform: 'browser',
  format: 'esm',
  bundle: true,
  minify: true,
  define: { assets: JSON.stringify(assets) },
});
await fs.mkdir('dist/.openai', { recursive: true });
await fs.copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
