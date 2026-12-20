// npm run build
// Bundles js/main.js -> js/site.min.js and css/site.css -> css/site.min.css,
// and inlines css/critical.css into index.html between the build:critical marks.
// GitHub Pages serves the repo as is, so commit the built files too.
import { build } from 'esbuild';
import { bundle } from 'lightningcss';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const targets = { safari: 15 << 16, ios_saf: 15 << 16, chrome: 100 << 16, firefox: 100 << 16 };
const css = file => bundle({ filename: file, minify: true, targets }).code.toString();

await build({ entryPoints: ['js/main.js'], outfile: 'js/site.min.js', bundle: true, minify: true, format: 'iife', target: ['es2020'], legalComments: 'none' });
writeFileSync('css/site.min.css', css('css/site.css'));
const critical = css('css/critical.css');

// ?v= changes whenever the file does, so visitors never mix old and new files.
const hash = f => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 8);
let html = readFileSync('index.html', 'utf8');
html = html.replace(/<!-- build:critical -->[\s\S]*?<!-- \/build:critical -->/, () => `<!-- build:critical -->\n<style>${critical}</style>\n<!-- /build:critical -->`);
for (const f of ['js/site.min.js', 'css/site.min.css']) html = html.replace(new RegExp(f.replace(/\./g, '\\.') + '(\\?v=\\w+)?"', 'g'), `${f}?v=${hash(f)}"`);
const videos = Object.fromEntries(readdirSync('assets/video').filter(f => /\.(mp4|webp)$/.test(f)).sort().map(f => [f, hash('assets/video/' + f)]));
html = html.replace(/(\/\* build:video \*\/)[\s\S]*?(\/\* \/build:video \*\/)/, (_, a, b) => a + JSON.stringify(videos) + b);
writeFileSync('index.html', html);

const kb = s => (Buffer.byteLength(s) / 1024).toFixed(1) + 'KB, ' + (gzipSync(s).length / 1024).toFixed(1) + 'KB gzipped';
console.log('js/site.min.js  ', kb(readFileSync('js/site.min.js')));
console.log('css/site.min.css', kb(readFileSync('css/site.min.css')));
console.log('critical css    ', kb(critical));
