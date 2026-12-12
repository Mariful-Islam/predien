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
test('contents and rendered nested, repeated and formatted headings share unique IDs', () => {
  const heading = { type: 'heading-three', children: [{ text: 'Measure ' }, { text: 'first!', bold: true }] };
  const { document, headings } = richText.prepareArticle([heading, { type: 'block-quote', children: [heading] }]);
  assert.deepEqual(headings.map(h => h.id), ['measure-first-1', 'measure-first-2']);
  const html = slateToHtml(document);
  for (const heading of headings) assert.ok(html.includes(`id="${heading.id}"`));
  assert.ok(html.includes('<strong>first!</strong>'));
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
