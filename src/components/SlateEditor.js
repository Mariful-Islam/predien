"use client"

import React, { useCallback, useMemo } from 'react'
import { Slate, Editable, withReact, useSlate } from 'slate-react'
import { createEditor, Editor, Element, Transforms, Text, Path } from 'slate'
import { withHistory } from 'slate-history'
import { TbArrowBackUp, TbArrowForwardUp, TbBold, TbItalic, TbUnderline, TbStrikethrough, TbCode, TbTypography, TbH1, TbH2, TbH3, TbList, TbListNumbers, TbQuote, TbSourceCode, TbAlignLeft, TbAlignCenter, TbAlignRight, TbLink, TbUnlink, TbPhotoPlus, TbClearFormatting, TbTable, TbRowInsertBottom, TbColumnInsertRight, TbTrash } from 'react-icons/tb'
import { deserialize } from '@/lib/rich-text-paste'
import { parseDocument, safeContentUrl } from '@/lib/rich-text'

const lists = ['bulleted-list', 'numbered-list']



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
  Transforms.setNodes(editor, { type: active ? 'paragraph' : lists.includes(type) ? 'list-item' : type }, { match: n => Element.isElement(n) && Editor.isBlock(editor, n) && !editor.isVoid(n) && !['table', 'table-row', 'table-cell'].includes(n.type) && n.children.some(Text.isText) })
  if (!active && lists.includes(type)) Transforms.wrapNodes(editor, { type, children: [] }, { match: n => n.type === 'list-item' })
}

const toolIcons = {
  Undo: TbArrowBackUp, Redo: TbArrowForwardUp, bold: TbBold, italic: TbItalic,
  underline: TbUnderline, strikethrough: TbStrikethrough, code: TbCode,
  Text: TbTypography, H1: TbH1, H2: TbH2, H3: TbH3, Bullets: TbList,
  Numbered: TbListNumbers, Quote: TbQuote, 'Code block': TbSourceCode,
  'Align left': TbAlignLeft, 'Align center': TbAlignCenter, 'Align right': TbAlignRight,
  'Insert table': TbTable, 'Add row': TbRowInsertBottom, 'Add column': TbColumnInsertRight, 'Delete table': TbTrash,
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

function Toolbar({ sticky }) {
  const editor = useSlate()
  const marks = Editor.marks(editor) || {}
  const [table] = Editor.nodes(editor, { match: n => n.type === 'table' })
  const cell = () => ({ type: 'table-cell', children: [{ type: 'paragraph', children: [{ text: '' }] }] })
  const insertTable = () => {
    const rows = window.prompt('Number of rows (1–20):', '3')
    if (rows === null) return
    const columns = window.prompt('Number of columns (1–20):', '3')
    if (columns === null) return
    const count = value => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 20
    if (!count(rows) || !count(columns)) return
    const node = { type: 'table', children: Array.from({ length: Number(rows) }, () => ({ type: 'table-row', children: Array.from({ length: Number(columns) }, cell) })) }
    const [block] = Editor.nodes(editor, { match: n => Element.isElement(n) && Editor.isBlock(editor, n), mode: 'highest' })
    const at = block ? Path.next(block[1]) : [editor.children.length]
    Transforms.insertNodes(editor, [node, { type: 'paragraph', children: [{ text: '' }] }], { at })
    Transforms.select(editor, Editor.start(editor, at))
  }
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
  return <div role="toolbar" aria-label="Text formatting" className={`${sticky ? "sticky top-0 rounded-t-xl" : "relative"} z-10 flex min-w-0 max-w-full flex-wrap items-center gap-1 border-b border-stone-200 bg-[#f8f9f5] p-2`}>
    <Tool label="Undo" disabled={!editor.history.undos.length} action={() => editor.undo()} />
    <Tool label="Redo" disabled={!editor.history.redos.length} action={() => editor.redo()} />
    {['bold', 'italic', 'underline', 'strikethrough', 'code'].map(type => <Tool key={type} label={type} active={!!marks[type]} action={() => mark(type)} />)}
    {[['paragraph', 'Text'], ['heading-one', 'H1'], ['heading-two', 'H2'], ['heading-three', 'H3'], ['bulleted-list', 'Bullets'], ['numbered-list', 'Numbered'], ['block-quote', 'Quote'], ['code-block', 'Code block']].map(([type, label]) => <Tool key={type} label={label} active={!!Array.from(Editor.nodes(editor, { match: n => Element.isElement(n) && n.type === type })).length} action={() => toggleBlock(editor, type)} />)}
    {['left', 'center', 'right'].map(align => <Tool key={align} label={`Align ${align}`} action={() => Transforms.setNodes(editor, { align }, { match: n => Element.isElement(n) && Editor.isBlock(editor, n) })} />)}
    <Tool label="Insert table" disabled={!!table} action={insertTable} />
    <Tool label="Add row" disabled={!table} action={() => {
      const [row] = Editor.nodes(editor, { match: n => n.type === 'table-row' })
      if (row) Transforms.insertNodes(editor, { type: 'table-row', children: row[0].children.map(() => cell()) }, { at: Path.next(row[1]) })
    }} />
    <Tool label="Add column" disabled={!table} action={() => {
      const [current] = Editor.nodes(editor, { match: n => n.type === 'table-cell' })
      if (current) Editor.withoutNormalizing(editor, () => {
        table[0].children.forEach((row, index) => Transforms.insertNodes(editor, cell(), { at: [...table[1], index, Math.min(current[1].at(-1) + 1, row.children.length)] }))
      })
    }} />
    <Tool label="Delete table" disabled={!table} action={() => Transforms.removeNodes(editor, { at: table[1] })} />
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
    case 'table': return <div {...attributes} className="my-4 overflow-x-auto"><table className="w-full border-collapse"><tbody>{children}</tbody></table></div>
    case 'table-row': return <tr {...props}>{children}</tr>
    case 'table-cell': {
      const Tag = element.header ? 'th' : 'td'
      return <Tag {...props} colSpan={element.colSpan || 1} rowSpan={element.rowSpan || 1} className={`h-auto min-w-[100px] border border-stone-300 px-3 py-1.5 align-top leading-snug [&_p]:my-0 [&_p]:leading-snug ${element.header ? 'bg-stone-100 font-semibold' : ''}`}>{children}</Tag>
    }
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

export default function SlateEditor({ onChange, value, pageScroll = false }) {
  const editor = useMemo(() => withRichPaste(withHistory(withReact(createEditor()))), [])
  const initialValue = useMemo(() => parseDocument(value), [])
  const renderElement = useCallback(props => <RenderElement {...props} />, [])
  const renderLeaf = useCallback(props => <Leaf {...props} />, [])
  return <div className={`rich-text-editor w-full min-w-0 max-w-full rounded-xl border border-stone-200 bg-white shadow-sm focus-within:border-[#87976c] focus-within:ring-2 focus-within:ring-[#87976c]/10 ${pageScroll ? "" : "overflow-hidden"}`}>
    <Slate editor={editor} initialValue={initialValue} onChange={nodes => {
      if (editor.operations.some(operation => operation.type !== 'set_selection')) onChange(nodes)
    }}>
      <Toolbar sticky={pageScroll} />
      <Editable id="description" aria-label="Blog description" renderElement={renderElement} renderLeaf={renderLeaf} spellCheck
        placeholder="Write your article or paste formatted content…"
        style={{ minHeight: 400, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', wordBreak: 'normal' }}
        className={`w-full min-w-0 max-w-full px-5 py-6 leading-relaxed text-stone-800 outline-none sm:px-7 ${pageScroll ? "" : "max-h-[70vh] overflow-x-hidden overflow-y-auto"}`}
        onKeyDown={event => {
          const [cell] = Editor.nodes(editor, { match: n => n.type === 'table-cell' })
          if (cell && event.key === 'Tab') {
            event.preventDefault()
            const [table] = Editor.nodes(editor, { match: n => n.type === 'table' })
            const cells = Array.from(Editor.nodes(editor, { at: table[1], match: n => n.type === 'table-cell' }))
            const index = cells.findIndex(([, path]) => Path.equals(path, cell[1]))
            const next = cells[index + (event.shiftKey ? -1 : 1)]
            if (next) Transforms.select(editor, Editor.start(editor, next[1]))
            else if (!event.shiftKey) {
              const at = [...table[1], table[0].children.length]
              Transforms.insertNodes(editor, { type: 'table-row', children: table[0].children.at(-1).children.map(() => ({ type: 'table-cell', children: [{ type: 'paragraph', children: [{ text: '' }] }] })) }, { at })
              Transforms.select(editor, Editor.start(editor, at))
            }
            return
          }
          if (cell && editor.selection && ['Backspace', 'Delete'].includes(event.key)) {
            const boundary = event.key === 'Backspace' ? Editor.isStart : Editor.isEnd
            if (boundary(editor, editor.selection.anchor, cell[1]) && boundary(editor, editor.selection.focus, cell[1])) {
              event.preventDefault()
              return
            }
          }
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
    <p className="m-0 max-w-full border-t border-stone-100 bg-stone-50/60 px-4 py-3 text-xs leading-relaxed text-stone-400">Paste from Word, Google Docs or a webpage to keep tables, headings, lists, links and emphasis. Use Tab to move between table cells. Use H2/H3 headings to build the article contents automatically.</p>
  </div>
}
