import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const filePath = resolve(process.cwd(), 'dist/client/sitemap-0.xml');
const content = readFileSync(filePath, 'utf8');
const fixed = content.replaceAll('<loc>https://cgpacalculatorai.com/</loc>', '<loc>https://cgpacalculatorai.com</loc>');
writeFileSync(filePath, fixed);
console.log('Sitemap root trailing slash removed.');