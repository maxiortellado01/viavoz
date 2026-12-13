import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'node_modules', 'onnxruntime-web', 'dist');
const destDir = path.join(rootDir, 'public', 'ort');

const FILES = [
  'ort-wasm-simd-threaded.asyncify.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
];

const STALE_FILES = [
  'ort-wasm-simd-threaded.mjs',
  'ort-wasm-simd-threaded.wasm',
  'ort-wasm-simd-threaded.jsep.mjs',
  'ort-wasm-simd-threaded.jsep.wasm',
];

export function copyOrtFiles() {
  if (!fs.existsSync(srcDir)) {
    return;
  }
  fs.mkdirSync(destDir, {recursive: true});

  for (const stale of STALE_FILES) {
    const stalePath = path.join(destDir, stale);
    if (fs.existsSync(stalePath)) {
      fs.rmSync(stalePath, {force: true});
    }
  }

  for (const file of FILES) {
    const src = path.join(srcDir, file);
    const dest = path.join(destDir, file);
    if (fs.existsSync(src) && !fs.existsSync(dest)) {
      fs.copyFileSync(src, dest);
    }
  }
}

copyOrtFiles();
