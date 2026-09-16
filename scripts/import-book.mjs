import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { load } from 'cheerio';
import { chapters, courseParts } from '../../maal-platform/src/data/machineLearning1.js';

const book = process.env.ML1_BOOK_ROOT || '/Users/he.wang/My Drive (wanghe51@gmail.com)/Books/MachineLearning1';
const cooked = path.resolve('../maal-platform/public/courses/ml1');
const out = path.resolve('public/book');
fs.mkdirSync(`${out}/examples`, { recursive: true });
fs.mkdirSync('src/data', { recursive: true });
fs.cpSync(`${cooked}/assets`, `${out}/assets`, { recursive: true });
if (fs.existsSync(`${cooked}/figures`)) fs.cpSync(`${cooked}/figures`, `${out}/figures`, { recursive: true });
fs.copyFileSync(`${book}/License.md`, `${out}/License.md`);
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const result = [];
for (const chapter of chapters) {
  const file = chapter.chapterFile.replace('.qmd', '.html');
  const rawText = fs.readFileSync(`${book}/docs/chapters/${file}`, 'utf8');
  const raw = load(rawText);
  const $ = load(fs.readFileSync(`${cooked}/chapters/${file}`, 'utf8'));
  const extension = {5:['projection','6.6'],12:['optimization','13.11'],23:['kernel','24.19'],24:['pca','25.12']}[chapter.number];
  if (extension) {
    const heading = raw(`main h2[data-number="${extension[1]}"]`);
    const anchor = heading.parent('section').attr('id');
    const node = $(`[id="${anchor}"]`);
    const context = (node.is('section') ? node : node.parent('section')).clone();
    context.find('script,style').remove();
    fs.writeFileSync(`${out}/examples/${extension[0]}-context.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../assets/katex/katex.min.css"><link rel="stylesheet" href="../assets/reader.css"><link rel="stylesheet" href="../embed.css"><script defer src="../bridge.js"></script><title>Book §${extension[1]}</title></head><body data-example="${extension[0]}-context"><main class="book-reader">${context.html()}</main></body></html>`);
  }
  const examples = [];
  raw('main section[id^="interactive-example-"]').each((index, element) => {
    const id = raw(element).attr('id');
    const rawHeading = raw(element).children('h2,h3').first();
    const number = rawHeading.attr('data-number');
    if (!number) throw new Error(`Missing book section number: ${id}`);
    const title = rawHeading.clone().find('.header-section-number,.anchorjs-link').remove().end().text().trim();
    const target = $(`[id="${id}"]`);
    const section = target.is('section') ? target : target.parent('section');
    if (section.length !== 1) throw new Error(`Missing cooked section: ${id}`);
    const key = `ch${String(chapter.number).padStart(2, '0')}-${index + 1}`;
    const theoryRaw = raw(element).prevAll('section').filter((_, s) => !raw(s).attr('id')?.startsWith('interactive-example-')).first();
    const parentRaw = raw(element).parent('section');
    const contextRaw = rawHeading.is('h3') ? parentRaw : theoryRaw;
    const contextId = contextRaw.attr('id');
    const contextNode = contextId ? $(`[id="${contextId}"]`) : $();
    const context = (contextNode.is('section') ? contextNode : contextNode.parent('section')).clone();
    context.find('section[id^="interactive-example-"],script,style,.ml-interactive,.interactive-block').remove();
    context.find('h2,h3').filter((_, e) => /Interactive example/.test($(e).text())).parent('section').remove();
    const contextHeading = contextRaw.children('h2,h3').first();
    const html = section.html();
    const original3d = /type\s*:\s*["'](?:surface|scatter3d|mesh3d)["']/.test(html);
    const document = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link rel="stylesheet" href="../assets/katex/katex.min.css"><link rel="stylesheet" href="../assets/reader.css"><link rel="stylesheet" href="../embed.css"><script src="../assets/plotly.min.js"></script><script defer src="../assets/book-interactives.js"></script><script defer src="../bridge.js"></script></head><body data-example="${key}"><main class="book-reader">${html}</main></body></html>`;
    fs.writeFileSync(`${out}/examples/${key}.html`, document);
    fs.writeFileSync(`${out}/examples/${key}-context.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../assets/katex/katex.min.css"><link rel="stylesheet" href="../assets/reader.css"><link rel="stylesheet" href="../embed.css"><script defer src="../bridge.js"></script><title>Book context: ${esc(title)}</title></head><body data-example="${key}-context"><main class="book-reader">${context.html() || '<p>The mathematical explanation accompanies the example.</p>'}</main></body></html>`);
    examples.push({ id: key, anchor: id, number, title, original3d, contextNumber: contextHeading.attr('data-number') || null, contextTitle: contextHeading.clone().find('.header-section-number').remove().end().text().trim() });
  });
  if (examples.length !== (chapter.number === 1 ? 2 : 3)) throw new Error(`Unexpected example count in ${file}`);
  result.push({ ...chapter, examples, sourceSha256: crypto.createHash('sha256').update(rawText).digest('hex') });
}
fs.writeFileSync('src/data/book.json', JSON.stringify({ title: 'Machine Learning 1', parts: courseParts, chapters: result }, null, 2));
console.log(`Imported ${result.flatMap(c => c.examples).length} original examples in ${result.length} chapters.`);
