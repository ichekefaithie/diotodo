import { useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Icon } from './Icons'
import { noteDate } from '../lib/date'
import type { Note } from '../types'

interface NoteEditorProps {
  note: Note | null
  onBack: () => void
  onAutoSave: (title: string, content: string) => void
  onSave: (title: string, content: string) => void
  onDelete: () => void
}

export function NoteEditor({ note, onBack, onAutoSave, onSave, onDelete }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title ?? '')
  const titleRef = useRef(note?.title ?? '')
  const [created] = useState(() => note?.createdAt ?? new Date().toISOString())
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [, forceUpdate] = useState(0)
  const editor = useEditor({
    extensions: [StarterKit, TaskList, TaskItem.configure({ nested: true })],
    content: note?.content ?? '',
    editorProps: {
      attributes: {
        class: 'note-prose',
        role: 'textbox',
        'aria-label': 'Note content',
        'aria-multiline': 'true',
        'data-placeholder': 'Start writing…',
      },
    },
    onSelectionUpdate: () => forceUpdate((value) => value + 1),
    onTransaction: () => forceUpdate((value) => value + 1),
    onUpdate: ({ editor }) => onAutoSave(titleRef.current, editor.getHTML()),
  })

  function applyLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const href = linkUrl.trim()
    if (href) {
      const normalized = /^https?:\/\//i.test(href) ? href : `https://${href}`
      editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run()
    } else {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
    }
    setLinkOpen(false)
    setLinkUrl('')
  }

  return (
    <div className="note-editor">
      <div className="editor-topbar">
        <button className="text-back" type="button" onClick={onBack}>
          <Icon name="back" size={22} />
          <span>Notes</span>
        </button>
        <div className="editor-top-actions">
          {note && <button className="icon-button editor-delete" type="button" aria-label="Delete note" title="Delete note" onClick={onDelete}><Icon name="trash" size={20} /></button>}
          <button className="primary-button editor-save" type="button" aria-label="Save note" onClick={() => onSave(title.trim() || 'Untitled note', editor?.getHTML() ?? '<p></p>')}>
            Save{' '}<span className="desktop-only">note</span>
          </button>
        </div>
      </div>

      <div className="writing-canvas">
        <input
          className="note-title-input"
          aria-label="Note title"
          placeholder="Untitled note"
          value={title}
          onChange={(event) => { titleRef.current = event.target.value; setTitle(event.target.value); onAutoSave(event.target.value, editor?.getHTML() ?? '<p></p>') }}
          maxLength={160}
        />
        <p className="note-created">CREATED {noteDate(created).toUpperCase()}</p>
        <div className="writing-rule" />
        <EditorContent editor={editor} className="note-content" />
      </div>

      <div className="formatting-dock">
        <div className="formatting-toolbar" role="toolbar" aria-label="Text formatting">
          <FormatButton label="Heading 1" active={editor?.isActive('heading', { level: 1 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}>H1</FormatButton>
          <FormatButton label="Heading 2" active={editor?.isActive('heading', { level: 2 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>H2</FormatButton>
          <FormatButton label="Bold" active={editor?.isActive('bold')} onClick={() => editor?.chain().focus().toggleBold().run()}><strong>B</strong></FormatButton>
          <FormatButton label="Italic" active={editor?.isActive('italic')} onClick={() => editor?.chain().focus().toggleItalic().run()}><em>I</em></FormatButton>
          <FormatButton label="Underline" active={editor?.isActive('underline')} onClick={() => editor?.chain().focus().toggleUnderline().run()}><u>U</u></FormatButton>
          <FormatButton label="Strikethrough" active={editor?.isActive('strike')} onClick={() => editor?.chain().focus().toggleStrike().run()}><s>S</s></FormatButton>
          <FormatButton label="Bulleted list" active={editor?.isActive('bulletList')} onClick={() => editor?.chain().focus().toggleBulletList().run()}><Icon name="list" size={21} /></FormatButton>
          <FormatButton label="Numbered list" active={editor?.isActive('orderedList')} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1.</FormatButton>
          <FormatButton label="Checklist" active={editor?.isActive('taskList')} onClick={() => editor?.chain().focus().toggleTaskList().run()}><Icon name="checklist" size={21} /></FormatButton>
          <FormatButton label="Quote" active={editor?.isActive('blockquote')} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>“</FormatButton>
          <FormatButton label="Code block" active={editor?.isActive('codeBlock')} onClick={() => editor?.chain().focus().toggleCodeBlock().run()}>{'</>'}</FormatButton>
          <FormatButton label="Divider" onClick={() => editor?.chain().focus().setHorizontalRule().run()}>—</FormatButton>
          <FormatButton label="Insert link" active={editor?.isActive('link')} onClick={() => {
            setLinkUrl(editor?.getAttributes('link').href ?? '')
            setLinkOpen((open) => !open)
          }}><Icon name="link" size={21} /></FormatButton>
          <FormatButton label="Undo" onClick={() => editor?.chain().focus().undo().run()}>↶</FormatButton>
          <FormatButton label="Redo" onClick={() => editor?.chain().focus().redo().run()}>↷</FormatButton>
        </div>
        {linkOpen && (
          <form className="link-popover" onSubmit={applyLink}>
            <label htmlFor="note-link">Link URL</label>
            <div>
              <input id="note-link" type="text" inputMode="url" placeholder="https://example.com" value={linkUrl} onChange={(event) => setLinkUrl(event.target.value)} autoFocus />
              <button type="submit">Apply</button>
            </div>
            <p>Leave empty and apply to remove a link.</p>
          </form>
        )}
      </div>
    </div>
  )
}

function FormatButton({ label, active, onClick, children }: {
  label: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className={`format-button${active ? ' is-active' : ''}`}
      aria-label={label}
      aria-pressed={Boolean(active)}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
