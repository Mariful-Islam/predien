import { safeContentUrl } from './rich-text';
const blocks: Record<string, string> = { P: 'paragraph', DIV: 'paragraph', H1: 'heading-one', H2: 'heading-two', H3: 'heading-three', H4: 'heading-three', H5: 'heading-three', H6: 'heading-three', BLOCKQUOTE: 'block-quote', UL: 'bulleted-list', OL: 'numbered-list', LI: 'list-item' }
// Import only meaningful document structure; discard scripts, styles and source fonts.
export function deserialize(node: any, marks: any = {}): any[] {
  if (node.nodeType === 3) return [{ text: node.textContent.replace(/\u00a0/g, ' '), ...marks }]
  if (node.nodeType !== 1 || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME'].includes(node.nodeName)) return []
  const tag = node.nodeName
  if (tag === 'BR') return [{ text: '\n', ...marks }]
  const next = { ...marks }
  if (['STRONG', 'B'].includes(tag) || Number(node.style.fontWeight) >= 600 || node.style.fontWeight === 'bold') next.bold = true
  if (['EM', 'I'].includes(tag) || node.style.fontStyle === 'italic') next.italic = true
  if (tag === 'U' || node.style.textDecoration.includes('underline')) next.underline = true
  if (['S', 'DEL', 'STRIKE'].includes(tag)) next.strikethrough = true
  if (tag === 'CODE') next.code = true
  if (tag === 'PRE') return [{ type: 'code-block', children: [{ type: 'code-line', children: [{ text: node.textContent }] }] }]
  if (tag === 'IMG') {
    const url = safeContentUrl(node.getAttribute('src'), true)
    return url ? [{ type: 'image', url, alt: node.getAttribute('alt') || '', children: [{ text: '' }] }] : []
  }
  let children = Array.from(node.childNodes as NodeListOf<ChildNode>).flatMap(child => deserialize(child, next))
  if (!children.length) children = [{ text: '' }]
  if (tag === 'TABLE') return [{ type: 'table', children: children.filter(child => child.type === 'table-row') }]
  if (['THEAD', 'TBODY', 'TFOOT'].includes(tag)) return children.filter(child => child.type === 'table-row')
  if (tag === 'TR') return [{ type: 'table-row', children: children.filter(child => child.type === 'table-cell') }]
  if (['TD', 'TH'].includes(tag)) {
    const content: any[] = []
    let inline: any[] = []
    const flush = () => { if (inline.length) content.push({ type: 'paragraph', children: inline }); inline = [] }
    for (const child of children) {
      if (typeof child.text === 'string' || child.type === 'link') inline.push(child)
      else { flush(); content.push(child) }
    }
    flush()
    const span = (name: string) => Math.min(100, Math.max(1, parseInt(node.getAttribute(name), 10) || 1))
    return [{ type: 'table-cell', header: tag === 'TH', colSpan: span('colspan'), rowSpan: span('rowspan'), children: content.length ? content : [{ type: 'paragraph', children: [{ text: '' }] }] }]
  }
  if (tag === 'A') {
    const url = safeContentUrl(node.getAttribute('href'))
    return url ? [{ type: 'link', url, children }] : children
  }
  if (tag === 'DIV' && children.some(child => child.type && child.type !== 'link' && child.type !== 'image')) return children
  if (blocks[tag]) {
    const align = ['left', 'center', 'right', 'justify'].includes(node.style.textAlign) ? node.style.textAlign : undefined
    return [{ type: blocks[tag], ...(align ? { align } : {}), children }]
  }
  return children
}

