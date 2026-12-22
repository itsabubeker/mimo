import { type ReactNode, useId, useState } from 'react'
import { type Table, useSaveRow } from '../lib/useSettings'
import { Button } from './Button'
import { ErrorNote } from './Field'
import { Icon } from './Icon'

type Item = { id: string; name: string; cover: string | null; archived: boolean }

type Props<T extends Item> = {
  table: Table
  title: string
  /** One of the items, like "habit". */
  noun: string
  /** Archived ones too. */
  items: T[]
  styleFor: (cover: string | null) => { image: string; tile: string }
  describe: (item: T) => ReactNode
  /** The form for an item, or for a new one when it's null. It calls close after saving or cancelling. */
  editor: (item: T | null, close: () => void) => ReactNode
  /** Shown with the archived items, like what restoring one changes. */
  restoreNote?: string
}

const NEW = 'new'

/** Items you can open one at a time to edit, add to and restore from the archive. */
export function ItemList<T extends Item>({
  table,
  title,
  noun,
  items,
  styleFor,
  describe,
  editor,
  restoreNote,
}: Props<T>) {
  const [open, setOpen] = useState<string | null>(null)
  const addId = useId()
  const headingId = useId()
  const newId = useId()

  const active = items.filter((item) => !item.archived)
  const archived = items.filter((item) => item.archived)
  // An archived item's form closes by itself.
  const openId = open === NEW || active.some((item) => item.id === open) ? open : null

  function closeNew() {
    setOpen(null)
    document.getElementById(addId)?.focus()
  }

  return (
    <section aria-labelledby={headingId} className="rounded-3xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="text-lg font-medium">
          {title}
        </h2>
        <Button
          id={addId}
          look="secondary"
          aria-expanded={openId === NEW}
          aria-controls={openId === NEW ? newId : undefined}
          onClick={() => setOpen(openId === NEW ? null : NEW)}
        >
          <Icon name="plus" className="mr-1.5 -ml-1 size-4" />
          Add {noun}
        </Button>
      </div>

      {openId === NEW && (
        <div
          id={newId}
          className="mt-4 rounded-2xl border border-line p-4 motion-safe:animate-enter"
        >
          <h3 className="mb-3 font-medium">New {noun}</h3>
          {editor(null, closeNew)}
        </div>
      )}

      {active.length === 0 ? (
        <p className="mt-3 text-sm text-muted">You don't have any {noun}s yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {active.map((item) => (
            <Row
              key={item.id}
              item={item}
              open={openId === item.id}
              onToggle={() => setOpen(openId === item.id ? null : item.id)}
              onClose={() => setOpen(null)}
              styleFor={styleFor}
              describe={describe}
              editor={editor}
            />
          ))}
        </ul>
      )}

      {archived.length > 0 && (
        <details className="group mt-2 border-t border-line pt-4">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1 rounded-full text-sm font-medium text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            Archived {noun}s ({archived.length})
            <Icon
              name="down"
              className="size-4 group-open:rotate-180 motion-safe:transition-transform"
            />
          </summary>
          {restoreNote && <p className="mt-2 text-xs text-muted">{restoreNote}</p>}
          <ul className="mt-2 space-y-2">
            {archived.map((item) => (
              <Archived key={item.id} table={table} item={item} styleFor={styleFor} />
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

type RowProps<T extends Item> = Pick<Props<T>, 'styleFor' | 'describe' | 'editor'> & {
  item: T
  open: boolean
  onToggle: () => void
  onClose: () => void
}

function Row<T extends Item>({
  item,
  open,
  onToggle,
  onClose,
  styleFor,
  describe,
  editor,
}: RowProps<T>) {
  const toggleId = useId()
  const editorId = useId()
  const style = styleFor(item.cover)

  function close() {
    onClose()
    document.getElementById(toggleId)?.focus()
  }

  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <div className={`shrink-0 rounded-2xl p-2 ${style.tile}`}>
          <img src={style.image} alt="" className="size-9" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium wrap-break-word">{item.name}</h3>
          <div className="text-xs text-muted">{describe(item)}</div>
        </div>
        <Button
          id={toggleId}
          look="secondary"
          aria-expanded={open}
          aria-controls={open ? editorId : undefined}
          onClick={onToggle}
          className="shrink-0"
        >
          {open ? 'Close' : 'Edit'}
          <span className="sr-only"> {item.name}</span>
        </Button>
      </div>

      {open && (
        <div id={editorId} className="mt-4 motion-safe:animate-enter">
          {editor(item, close)}
        </div>
      )}
    </li>
  )
}

function Archived<T extends Item>({
  table,
  item,
  styleFor,
}: Pick<Props<T>, 'table' | 'styleFor'> & { item: T }) {
  const restore = useSaveRow(table)
  const style = styleFor(item.cover)

  return (
    <li className="space-y-2">
      <div className="flex items-center gap-3">
        <div className={`shrink-0 rounded-xl p-1 opacity-70 ${style.tile}`}>
          <img src={style.image} alt="" className="size-7" />
        </div>
        <p className="min-w-0 flex-1 text-sm wrap-break-word">{item.name}</p>
        <Button
          look="secondary"
          busy={restore.isPending}
          onClick={() => restore.mutate({ id: item.id, values: { archived: false } })}
          className="shrink-0"
        >
          Restore
          <span className="sr-only"> {item.name}</span>
        </Button>
      </div>
      {restore.isError && <ErrorNote>{restore.error.message}</ErrorNote>}
    </li>
  )
}
