// Copie Tesseract dans public/ocr pour une lecture 100 % locale, sans appel à un service tiers.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
mkdirSync('public/ocr', { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js');
for (const f of readdirSync('node_modules/tesseract.js-core')) if (/lstm\.wasm\.js$/.test(f)) cpSync(`node_modules/tesseract.js-core/${f}`, `public/ocr/${f}`);
cpSync('node_modules/@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz', 'public/ocr/fra.traineddata.gz');
