"use client"

import React, { useCallback, useMemo } from 'react'
import { Slate, Editable, withReact, useSlate } from 'slate-react'
import { createEditor, Editor, Element, Transforms, Text } from 'slate'
import { withHistory } from 'slate-history'
import { TbArrowBackUp, TbArrowForwardUp, TbBold, TbItalic, TbUnderline, TbStrikethrough, TbCode, TbTypography, TbH1, TbH2, TbH3, TbList, TbListNumbers, TbQuote, TbSourceCode, TbAlignLeft, TbAlignCenter, TbAlignRight, TbLink, TbUnlink, TbPhotoPlus, TbClearFormatting } from 'react-icons/tb'
import { parseDocument, safeContentUrl } from '@/lib/rich-text'

const lists = ['bulleted-list', 'numbered-list']
const blocks = { P: 'paragraph', DIV: 'paragraph', H1: 'heading-one', H2: 'heading-two', H3: 'heading-three', H4: 'heading-three', H5: 'heading-three', H6: 'heading-three', BLOCKQUOTE: 'block-quote', UL: 'bulleted-list', OL: 'numbered-list', LI: 'list-item' }

// Import only meaningful document structure; discard scripts, styles and source fonts.
function deserialize(node, marks = {}) {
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
  let children = Array.from(node.childNodes).flatMap(child => deserialize(child, next))
  if (!children.length) children = [{ text: '' }]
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

function withRichPaste(editor) {
  const { insertData, isInline, isVoid } = editor
  editor.isInline = element => element.type === 'link' || isInline(element)
  editor.isVoid = element => element.type === 'image' || isVoid(element)
  editor.insertData = data => {
    // Preserve native Slate fragments when copying inside the editor.
    if (data.getData('application/x-slate-fragment')) return insertData(data)
    const html = data.getData('text/html')
    if (html) {
      const body = new DOMParser().parseFromString(html, 'text/html').body
      const imported = Array.from(body.childNodes).flatMap(node => deserialize(node))
      const fragment = []
      let inline = []
      const flush = () => {
        if (inline.some(node => node.type || node.text.trim())) fragment.push({ type: 'paragraph', children: inline })
        inline = []
      }
      for (const node of imported) {
        if (Text.isText(node) || node.type === 'link') inline.push(node)
        else { flush(); fragment.push(node) }
      }
      flush()
      if (fragment.length) {
        Transforms.insertFragment(editor, fragment)
        return
      }
    }
    insertData(data)
  }
  return editor
}

function toggleBlock(editor, type) {
  const [active] = Editor.nodes(editor, { match: n => Element.isElement(n) && n.type === type })
  Transforms.unwrapNodes(editor, { match: n => Element.isElement(n) && lists.includes(n.type), split: true })
  Transforms.setNodes(editor, { type: active ? 'paragraph' : lists.includes(type) ? 'list-item' : type }, { match: n => Element.isElement(n) && Editor.isBlock(editor, n) && !editor.isVoid(n) })
  if (!active && lists.includes(type)) Transforms.wrapNodes(editor, { type, children: [] })
}

const toolIcons = {
  Undo: TbArrowBackUp, Redo: TbArrowForwardUp, bold: TbBold, italic: TbItalic,
  underline: TbUnderline, strikethrough: TbStrikethrough, code: TbCode,
  Text: TbTypography, H1: TbH1, H2: TbH2, H3: TbH3, Bullets: TbList,
  Numbered: TbListNumbers, Quote: TbQuote, 'Code block': TbSourceCode,
  'Align left': TbAlignLeft, 'Align center': TbAlignCenter, 'Align right': TbAlignRight,
  Link: TbLink, Unlink: TbUnlink, Image: TbPhotoPlus, 'Clear formatting': TbClearFormatting,
}

function Tool({ label, active, action, disabled = false }) {
  const Icon = toolIcons[label]
  return <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled}
    onMouseDown={event => event.preventDefault()}
    onClick={action}
    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#87976c] disabled:pointer-events-none disabled:opacity-30 ${active ? 'border-[#d5ddc8] bg-[#e9eedf] text-[#4d6038] shadow-sm' : 'border-transparent text-stone-500 hover:border-stone-200 hover:bg-white hover:text-stone-900 hover:shadow-sm'}`}>
    <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
  </button>
}

function Toolbar() {
  const editor = useSlate()
  const marks = Editor.marks(editor) || {}
  const mark = type => marks[type] ? Editor.removeMark(editor, type) : Editor.addMark(editor, type, true)
  const addLink = () => {
    const input = window.prompt('Link URL (https://…):')
    if (input === null) return
    const url = safeContentUrl(input)
    if (!url) return
    Transforms.unwrapNodes(editor, { match: n => Element.isElement(n) && n.type === 'link', split: true })
    if (!editor.selection || Editor.string(editor, editor.selection) === '') {
      Transforms.insertNodes(editor, { type: 'link', url, children: [{ text: url }] })
    } else {
      Transforms.wrapNodes(editor, { type: 'link', url, children: [] }, { split: true })
      Transforms.collapse(editor, { edge: 'end' })
    }
  }
  return <div role="toolbar" aria-label="Text formatting" className="relative z-10 flex min-w-0 max-w-full flex-wrap items-center gap-1 border-b border-stone-200 bg-[#f8f9f5] p-2">
    <Tool label="Undo" disabled={!editor.history.undos.length} action={() => editor.undo()} />
    <Tool label="Redo" disabled={!editor.history.redos.length} action={() => editor.redo()} />
    {['bold', 'italic', 'underline', 'strikethrough', 'code'].map(type => <Tool key={type} label={type} active={!!marks[type]} action={() => mark(type)} />)}
    {[['paragraph', 'Text'], ['heading-one', 'H1'], ['heading-two', 'H2'], ['heading-three', 'H3'], ['bulleted-list', 'Bullets'], ['numbered-list', 'Numbered'], ['block-quote', 'Quote'], ['code-block', 'Code block']].map(([type, label]) => <Tool key={type} label={label} active={!!Array.from(Editor.nodes(editor, { match: n => Element.isElement(n) && n.type === type })).length} action={() => toggleBlock(editor, type)} />)}
    {['left', 'center', 'right'].map(align => <Tool key={align} label={`Align ${align}`} action={() => Transforms.setNodes(editor, { align }, { match: n => Element.isElement(n) && Editor.isBlock(editor, n) })} />)}
    <Tool label="Link" action={addLink} />
    <Tool label="Unlink" action={() => Transforms.unwrapNodes(editor, { match: n => Element.isElement(n) && n.type === 'link', split: true })} />
    <Tool label="Image" action={() => {
      const url = safeContentUrl(window.prompt('Image URL (https://… or /uploads/…):'), true)
      if (!url) return
      const alt = window.prompt('Describe the image for accessibility:') || ''
      Transforms.insertNodes(editor, [{ type: 'image', url, alt, children: [{ text: '' }] }, { type: 'paragraph', children: [{ text: '' }] }])
    }} />
    <Tool label="Clear formatting" action={() => {
      for (const type of ['bold', 'italic', 'underline', 'strikethrough', 'code']) {
        Editor.removeMark(editor, type)
        Transforms.unsetNodes(editor, type, { match: Text.isText, split: true })
      }
    }} />
  </div>
}

function RenderElement({ attributes, children, element }) {
  const props = { ...attributes, style: { textAlign: element.align } }
  switch (element.type) {
    case 'heading-one': return <h1 {...props} className="mb-3 mt-6 text-3xl font-bold">{children}</h1>
    case 'heading-two': return <h2 {...props} className="mb-3 mt-5 text-2xl font-bold">{children}</h2>
    case 'heading-three': return <h3 {...props} className="mb-2 mt-4 text-xl font-semibold">{children}</h3>
    case 'bulleted-list': return <ul {...props} className="my-3 list-disc pl-6">{children}</ul>
    case 'numbered-list': return <ol {...props} className="my-3 list-decimal pl-6">{children}</ol>
    case 'list-item': return <li {...props}>{children}</li>
    case 'block-quote': return <blockquote {...props} className="my-4 border-l-4 border-blue-400 pl-4 italic">{children}</blockquote>
    case 'code-block': return <pre {...props} className="my-4 max-w-full whitespace-pre-wrap break-words rounded bg-slate-100 p-4 font-mono dark:bg-slate-800">{children}</pre>
    case 'code-line': return <div {...props}>{children}</div>
    case 'link': return <a {...props} href={safeContentUrl(element.url)} className="text-blue-600 underline">{children}</a>
    case 'image': return <div {...props}>{children}<div contentEditable={false}><img src={safeContentUrl(element.url, true)} alt={element.alt || ''} className="my-4 max-h-96 max-w-full rounded" /></div></div>
    default: return <p {...props} className="mb-4">{children}</p>
  }
}
function Leaf({ attributes, children, leaf }) {
  if (leaf.bold) children = <strong>{children}</strong>
  if (leaf.italic) children = <em>{children}</em>
  if (leaf.underline) children = <u>{children}</u>
  if (leaf.strikethrough) children = <s>{children}</s>
  if (leaf.code) children = <code className="rounded bg-slate-100 px-1 font-mono dark:bg-slate-800">{children}</code>
  return <span {...attributes}>{children}</span>
}

export default function SlateEditor({ onChange, value }) {
  const editor = useMemo(() => withRichPaste(withHistory(withReact(createEditor()))), [])
  const initialValue = useMemo(() => parseDocument(value), [])
  const renderElement = useCallback(props => <RenderElement {...props} />, [])
  const renderLeaf = useCallback(props => <Leaf {...props} />, [])
  return <div className="rich-text-editor w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm focus-within:border-[#87976c] focus-within:ring-2 focus-within:ring-[#87976c]/10">
    <Slate editor={editor} initialValue={initialValue} onChange={nodes => {
      if (editor.operations.some(operation => operation.type !== 'set_selection')) onChange(nodes)
    }}>
      <Toolbar />
      <Editable id="description" aria-label="Blog description" renderElement={renderElement} renderLeaf={renderLeaf} spellCheck
        placeholder="Write your article or paste formatted content…"
        style={{ minHeight: 400, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'normal' }}
        className="w-full min-w-0 max-w-full max-h-[70vh] overflow-x-hidden overflow-y-auto px-5 py-6 leading-relaxed text-stone-800 outline-none sm:px-7"
        onKeyDown={event => {
          if (event.key === 'Enter') {
            const [block] = Editor.nodes(editor, { match: n => Element.isElement(n) && Editor.isBlock(editor, n), mode: 'lowest' })
            if (event.shiftKey) {
              event.preventDefault()
              editor.insertText('\n')
              return
            }
            if (block && block[0].type !== 'paragraph' && Editor.string(editor, block[1]) === '') {
              event.preventDefault()
              Transforms.unwrapNodes(editor, { match: n => Element.isElement(n) && lists.includes(n.type), split: true })
              Transforms.setNodes(editor, { type: 'paragraph' }, { match: n => Element.isElement(n) && Editor.isBlock(editor, n) })
              return
            }
          }
          if (!(event.ctrlKey || event.metaKey)) return
          const type = { b: 'bold', i: 'italic', u: 'underline', '`': 'code' }[event.key.toLowerCase()]
          if (type) {
            event.preventDefault()
            Editor.marks(editor)?.[type] ? Editor.removeMark(editor, type) : Editor.addMark(editor, type, true)
          }
        }} />
    </Slate>
    <p className="m-0 max-w-full border-t border-stone-100 bg-stone-50/60 px-4 py-3 text-xs leading-relaxed text-stone-400">Paste from Word, Google Docs or a webpage to keep headings, lists, links and emphasis. Use H2/H3 headings to build the article contents automatically.</p>
  </div>
}
