const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file, imports = {}) {
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', source)(name => imports[name] || require(name), module, module.exports);
  return module.exports;
}
const richText = load('src/lib/rich-text.ts');
const { slateToHtml } = load('src/components/slatetoHtml.ts', { '@/lib/rich-text': richText });
test('existing JSON and plain-text descriptions remain readable', () => {
  assert.equal(richText.nodeText(richText.parseDocument('Legacy article')[0]), 'Legacy article');
  assert.equal(richText.parseDocument('[{"type":"paragraph","children":[{"text":"Saved"}]}]')[0].children[0].text, 'Saved');
  assert.equal(richText.parseDocument(null)[0].children[0].text, '');
});
test('article headings skip the page title, preserve formatting, and keep unique fragments', () => {
  const heading = { type: 'heading-three', children: [{ text: 'Measure ' }, { text: 'first!', bold: true }] };
  const title = { type: 'heading-one', children: [{ text: 'Article' }] };
  const distinct = { type: 'heading-three', children: [{ text: 'Measure first?' }] };
  const { document, headings } = richText.prepareArticle([title, heading, { type: 'block-quote', children: [heading, distinct] }], 'Article');
  assert.deepEqual(headings.map(h => h.id), ['measure-first', 'measure-first-2']);
  const html = slateToHtml(document);
  for (const heading of headings) assert.ok(html.includes(`id="${heading.id}"`));
  assert.ok(html.includes('<strong>first!</strong>'));
  assert.ok(!html.includes('Article'));
});
test('duplicate anchor text retains distinct link destinations', () => {
  const link = url => ({ type: 'link', url, children: [{ text: 'Documentation' }] });
  const { document } = richText.prepareArticle([
    { type: 'paragraph', children: [link('https://example.com/one'), link('https://example.com/one'), link('https://example.com/two')] },
  ]);
  const html = slateToHtml(document);
  assert.equal((html.match(/<a /g) || []).length, 2);
  assert.ok(html.includes('Documentation (example.com/two)'));
});
test('published formatting is semantic and rejects unsafe links and images', () => {
  const html = slateToHtml([
    { type: 'heading-one', children: [{ text: '<Title>' }] },
    { type: 'link', url: 'javascript:alert(1)', children: [{ text: 'Unsafe' }] },
    { type: 'image', url: 'data:text/html,bad', children: [{ text: '' }] },
    { type: 'link', url: 'https://example.com', children: [{ text: 'Safe' }] },
    { type: 'code-block', children: [{ text: '<script>bad()</script>' }] },
    { type: 'image', url: '/uploads/example.jpg', alt: 'An "image"', children: [{ text: '' }] },
  ]);
  assert.ok(html.includes('<h2'));
  assert.ok(!html.includes('<h1'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(!html.includes('data:text'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('href="https://example.com"'));
  assert.ok(html.includes('loading="lazy"'));
  assert.ok(html.includes('alt="An &quot;image&quot;"'));
});

const { deserialize } = load('src/lib/rich-text-paste.ts', { './rich-text': richText });
function element(tag, children = [], attributes = {}) {
  return { nodeType: 1, nodeName: tag, childNodes: children,
    style: { fontWeight: '', fontStyle: '', textDecoration: '', textAlign: '' },
    getAttribute: name => attributes[name] || null };
}
const text = value => ({ nodeType: 3, textContent: value });
test('pasted HTML tables retain rows, header cells, merged cells and formatted content through saving and publication', () => {
  const source = element('TABLE', [element('TBODY', [
    text('\n'),
    element('TR', [element('TH', [element('B', [text('Heading')])], { colspan: '2' })]),
    element('TR', [element('TD', [element('P', [text('First')]), element('P', [text('Second')])], { rowspan: '2' }), element('TD', [text('Other')])]),
  ])]);
  const nodes = deserialize(source);
  assert.equal(nodes[0].type, 'table');
  assert.equal(nodes[0].children.length, 2);
  assert.equal(nodes[0].children[0].children[0].header, true);
  assert.equal(nodes[0].children[0].children[0].colSpan, 2);
  assert.equal(nodes[0].children[1].children[0].children.length, 2);
  const saved = richText.parseDocument(JSON.stringify(nodes));
  const html = slateToHtml(saved);
  assert.ok(html.includes('<table'));
  assert.ok(html.includes('<tbody><tr><th colspan="2"'));
  assert.ok(html.includes('<strong>Heading</strong>'));
  assert.ok(html.includes('rowspan="2"'));
  assert.ok(html.includes('Second'));
});
test('empty pasted cells stay editable and unsafe cell content is discarded', () => {
  const nodes = deserialize(element('TABLE', [element('TR', [
    element('TD'), element('TD', [element('SCRIPT', [text('bad')]), element('A', [text('Safe text')], { href: 'javascript:bad()' })]),
  ])]));
  assert.deepEqual(nodes[0].children[0].children[0].children, [{ type: 'paragraph', children: [{ text: '' }] }]);
  const html = slateToHtml(nodes);
  assert.ok(!html.includes('bad'));
  assert.ok(html.includes('Safe text'));
});
