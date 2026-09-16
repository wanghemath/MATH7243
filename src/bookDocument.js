const sharedResources = new Map();
const bookPath = path => `${import.meta.env.BASE_URL}book/${path}`;
const stylesheets = [
  'assets/katex/katex.min.css',
  'assets/reader.css',
  'embed.css',
].map(bookPath);

async function fetchText(path, kind) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    signal: AbortSignal.timeout(30000),
  });
  const type = response.headers.get('content-type') || '';
  const expected = { html: /text\/html/, css: /text\/css/, js: /(?:javascript|ecmascript)/ };
  if (!response.ok || new URL(response.url).origin !== location.origin || !expected[kind].test(type)) {
    throw new Error('A required book resource could not be loaded.');
  }
  return response.text();
}

function shared(path, kind) {
  if (!sharedResources.has(path)) {
    sharedResources.set(path, fetchText(path, kind).catch(error => {
      sharedResources.delete(path);
      throw error;
    }));
  }
  return sharedResources.get(path);
}

function script(document, source) {
  const node = document.createElement('script');
  // A literal closing tag inside a library string must survive srcdoc parsing.
  node.textContent = source.replace(/<\/script/gi, '<\\/script');
  return node;
}

export async function loadBookDocument(id, context) {
  const path = bookPath(`examples/${id}${context ? '-context' : ''}.html`);
  const [html, css, plotly, globals, bridge] = await Promise.all([
    fetchText(path, 'html'),
    Promise.all(stylesheets.map(path => shared(path, 'css'))),
    context ? '' : shared(bookPath('assets/plotly.min.js'), 'js'),
    context ? '' : shared(bookPath('assets/book-interactives.js'), 'js'),
    shared(bookPath('bridge.js'), 'js'),
  ]);
  const source = new DOMParser().parseFromString(html, 'text/html');
  const main = source.querySelector('main.book-reader');
  if (!main) throw new Error('The requested book section could not be loaded.');

  // Fetch in the authenticated parent; the opaque-origin frame receives no credentials
  // and needs no external scripts, stylesheets, or injected hosting-page bootstrap.
  const document = window.document.implementation.createHTMLDocument(source.title);
  document.documentElement.lang = 'en';
  const viewport = document.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width,initial-scale=1';
  const base = document.createElement('base');
  base.href = new URL(path, location.href).href;
  const style = document.createElement('style');
  style.textContent = css.join('\n');
  document.head.append(viewport, base, style);
  if (plotly) document.head.append(script(document, plotly));
  document.body.dataset.example = `${id}${context ? '-context' : ''}`;
  document.body.append(document.importNode(main, true));
  if (globals) document.body.append(script(document, globals));
  document.body.append(script(document, bridge));
  return '<!doctype html>' + document.documentElement.outerHTML;
}
