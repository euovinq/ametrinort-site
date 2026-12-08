import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = 'https://espelho.invalid';
const ignored = new Set(['.git', '.vercel', 'node_modules']);
const external = new Set();
const missing = [];
const checked = new Map();

async function* scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* scan(path);
    else if (entry.isFile() && /\.(?:html|css)$/i.test(entry.name)) yield path;
  }
}

function decodeEntities(value) {
  const named = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: '\u00a0' };
  return value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, entity) => {
    if (!entity.startsWith('#')) return named[entity.toLowerCase()];
    const code = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
  });
}

async function exists(pathname) {
  const path = join(root, '.' + decodeURIComponent(pathname));
  const info = await stat(path).catch(() => null);
  if (info?.isDirectory()) {
    return (await stat(join(path, 'index.html')).catch(() => null))?.isFile();
  }
  return info?.isFile() && !pathname.endsWith('/');
}

async function check(value, page, file, line) {
  const url = value.trim();
  if (!url || url.startsWith('#')) return;

  try {
    const target = new URL(url, page);
    if (target.origin !== base) {
      if (['http:', 'https:', 'mailto:', 'tel:'].includes(target.protocol)) external.add(url);
      return;
    }

    if (!checked.has(target.pathname)) checked.set(target.pathname, await exists(target.pathname));
    if (checked.get(target.pathname)) return;
  } catch {
    // Inclui URLs inválidas no mesmo relatório das referências ausentes.
  }
  missing.push(`${file}:${line} ${url}`);
}

function* srcset(value) {
  // A vírgula pode fazer parte da URL, inclusive em imagens data:.
  const candidates = /[^\s,][^\s]*/g;
  while (true) {
    const match = candidates.exec(value);
    if (!match) return;
    yield match[0].replace(/,+$/, '');
    if (!match[0].endsWith(',')) {
      const separator = value.indexOf(',', candidates.lastIndex);
      if (separator === -1) return;
      candidates.lastIndex = separator + 1;
    }
  }
}

function* cssLinks(css) {
  const tokens = /\/\*[\s\S]*?\*\/|\burl\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi;
  for (const match of css.matchAll(tokens)) {
    const value = match.slice(1).find((part) => part !== undefined);
    if (value !== undefined) yield [value, match.index];
  }
}

function* htmlLinks(html) {
  const tags = /<!--[\s\S]*?-->|<(script|style)\b((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/\1\s*>|<[a-z][\w:-]*\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  const attributes = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const tag of html.matchAll(tags)) {
    if (tag[0].startsWith('<!--')) continue;
    const attributeText = tag[2] ?? tag[4];
    const offset = tag.index + tag[0].match(/^<[\w:-]+/)[0].length;
    for (const attr of attributeText.matchAll(attributes)) {
      const name = attr[1].toLowerCase();
      const value = decodeEntities(attr[2] ?? attr[3] ?? attr[4] ?? '');
      const index = offset + attr.index;
      if (name === 'href' || name === 'src' || name === 'action') yield [value, index];
      if (name === 'srcset') {
        for (const url of srcset(value)) yield [url, index];
      }
      if (name === 'style') {
        for (const [url] of cssLinks(value)) yield [url, index];
      }
      if (name === 'data-structure-gallery') {
        for (const url of JSON.parse(value)) yield [url, index];
      }
    }
    if (tag[1]?.toLowerCase() === 'style') {
      const cssOffset = offset + attributeText.length + 1;
      for (const [url, index] of cssLinks(tag[3])) yield [url, cssOffset + index];
    }
  }
}

let files = 0;
for await (const path of scan(root)) {
  const file = relative(root, path);
  const source = await readFile(path, 'utf8');
  const page = new URL('/' + file.replace(/(^|\/)index\.html$/i, '$1'), base);
  const links = /\.html$/i.test(file) ? htmlLinks(source) : cssLinks(source);

  for (const [url, index] of links) {
    const line = source.slice(0, index).split('\n').length;
    await check(url, page, file, line);
  }
  files++;
}

if (missing.length) {
  console.error(missing.join('\n'));
  process.exitCode = 1;
}
console.log(`${files} arquivos verificados, ${checked.size} caminhos internos, ${missing.length} referências quebradas.`);
console.log('Links externos, canônicos e contatos:');
for (const url of [...external].sort()) console.log(url);
