import { type ComponentProps, type ReactNode, useId } from 'react'
import { Icon } from './Icon'

type Shared = {
  label: string
  hint?: ReactNode
  className?: string
}

function Hint({ id, children }: { id: string; children?: ReactNode }) {
  return children ? (
    <p id={id} className="mt-1 px-1 text-xs text-muted">
      {children}
    </p>
  ) : null
}

/** A labelled text box. The suffix, like a unit, sits inside it on the right. */
export function Field({
  label,
  hint,
  suffix,
  className = '',
  ...input
}: Shared & { suffix?: string } & Omit<ComponentProps<'input'>, 'className'>) {
  const id = useId()
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1 block px-1 text-xs font-medium text-muted">
        {label}
      </label>
      <label className="field pr-4 text-sm text-muted">
        {/* 16px text on phones, because iPhones zoom in on anything smaller. */}
        <input
          {...input}
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="h-full w-full min-w-0 [appearance:textfield] rounded-full pl-4 text-base text-ink outline-none md:text-sm [&::-webkit-inner-spin-button]:appearance-none"
        />
        {suffix && <span className="shrink-0 pl-1">{suffix}</span>}
      </label>
      <Hint id={`${id}-hint`}>{hint}</Hint>
    </div>
  )
}

/** A whole number box, for points, days and limits. */
export function NumberField(props: Shared & { suffix?: string } & ComponentProps<'input'>) {
  return <Field type="number" inputMode="numeric" step="1" {...props} />
}

export function SelectField({
  label,
  hint,
  className = '',
  children,
  ...select
}: Shared & Omit<ComponentProps<'select'>, 'className'>) {
  const id = useId()
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className="mb-1 block px-1 text-xs font-medium text-muted">
        {label}
      </label>
      <label className="field relative">
        <select
          {...select}
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="h-full w-full min-w-0 cursor-pointer appearance-none truncate rounded-full bg-transparent pr-10 pl-4 text-base outline-none md:text-sm"
        >
          {children}
        </select>
        <Icon name="down" className="pointer-events-none absolute right-3.5 size-4 text-muted" />
      </label>
      <Hint id={`${id}-hint`}>{hint}</Hint>
    </div>
  )
}

export function CheckField({
  label,
  hint,
  className = '',
  ...input
}: Shared & Omit<ComponentProps<'input'>, 'className' | 'type'>) {
  const id = useId()
  return (
    <label className={`flex items-start gap-2.5 px-1 text-sm ${className}`}>
      <input
        {...input}
        type="checkbox"
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="checkbox mt-px"
      />
      <span className="min-w-0">
        {label}
        {hint && (
          <span id={`${id}-hint`} className="block text-xs text-muted">
            {hint}
          </span>
        )}
      </span>
    </label>
  )
}

/** A short note before saving, like what a change will do. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-peach px-3 py-2 text-xs motion-safe:animate-enter">
      {children}
    </p>
  )
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-rose px-3 py-2 text-xs motion-safe:animate-enter">
      {children}
    </p>
  )
}
