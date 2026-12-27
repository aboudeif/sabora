// Build the frontend bundle Tauri embeds: copy index.html + src/ into
// dist/. Sabora has no bundler and no frontend dependencies, so the
// "build" is a clean copy of exactly the files the app loads.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'index.html'), join(dist, 'index.html'));
cpSync(join(root, 'src'), join(dist, 'src'), { recursive: true });
console.log('frontend built into dist/');
