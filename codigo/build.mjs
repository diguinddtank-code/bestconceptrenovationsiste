import esbuild from 'esbuild';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
const out = '../site/assets/', watch = process.argv.includes('--watch');
const html = () => { copyFileSync('src/index.html', '../site/index.html'); writeFileSync(out + 'site.css', esbuild.transformSync(`:root{--rolo:url(data:image/webp;base64,${readFileSync(out + 'rolo.webp').toString('base64')})}\n` + readFileSync('src/style.css', 'utf8'), { loader: 'css', minify: true }).code);
  const o = {}; for (const n of ['hero-before', 'hero-after', 'hero-before-p', 'hero-after-p']) o[n] = 'data:image/webp;base64,' + readFileSync(out + n + '.webp').toString('base64'); writeFileSync(out + 'parede-offline.js', 'window.BCR_IMG=' + JSON.stringify(o)); };
const opt = { entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: out + 'site.js', logLevel: 'info', plugins: [{ name: 'h', setup: b => b.onEnd(html) }] };
if (watch) (await esbuild.context(opt)).watch(); else await esbuild.build(opt);
