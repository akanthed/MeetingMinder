import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { CheckCircle2, ChevronDown, Circle } from 'lucide-react'
import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  pulse?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const BUTTON_VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
}

export function Button({
  variant = 'primary',
  pulse = false,
  className,
  leftIcon,
  rightIcon,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'btn-base',
        BUTTON_VARIANTS[variant],
        pulse && 'animate-soft-pulse',
        className,
      )}
      {...props}
    >
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  )
}

interface SelectorCardProps {
  icon: LucideIcon
  label: string
  description?: string
  selected: boolean
  onClick: () => void
  index?: number
}

export function SelectorCard({
  icon: Icon,
  label,
  description,
  selected,
  onClick,
  index = 0,
}: SelectorCardProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut', delay: index * 0.03 }}
      className={clsx(
        'card-interactive w-full rounded-2xl border px-4 py-3 text-left',
        selected
          ? 'border-blue-400 bg-blue-50 shadow-[0_10px_24px_rgba(37,99,235,0.14)]'
          : 'border-slate-200 bg-white',
      )}
      aria-pressed={selected}
    >
      <div className="flex items-start gap-3">
        <div
          className={clsx(
            'rounded-lg p-2',
            selected ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600',
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-900 md:text-base">{label}</p>
          {description ? <p className="mt-1 text-sm text-slate-600">{description}</p> : null}
        </div>

        <div className="mt-0.5 text-slate-400">
          {selected ? (
            <CheckCircle2 className="h-5 w-5 text-blue-600" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </div>
      </div>
    </motion.button>
  )
}

interface ToggleSwitchProps {
  label: string
  checked: boolean
  onChange: (next: boolean) => void
}

export function ToggleSwitch({ label, checked, onChange }: ToggleSwitchProps) {
  return (
    <div className="surface-alt flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold text-slate-900 md:text-base">{label}</p>
        <p className="mt-0.5 text-xs text-slate-500">{checked ? 'Enabled' : 'Disabled'}</p>
      </div>

      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        className={clsx(
          'relative h-8 w-14 rounded-full border transition duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2',
          checked ? 'border-blue-500 bg-blue-500' : 'border-slate-300 bg-slate-200',
        )}
        onClick={() => onChange(!checked)}
      >
        <span
          className={clsx(
            'absolute top-[2px] h-6 w-6 rounded-full bg-white shadow transition duration-200',
            checked ? 'left-[30px]' : 'left-[2px]',
          )}
        />
      </button>
    </div>
  )
}

interface CollapsibleSectionProps extends PropsWithChildren {
  id: string
  title: string
  open: boolean
  onToggle: () => void
}

export function CollapsibleSection({
  id,
  title,
  open,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  return (
    <section className="card-surface overflow-hidden">
      <button
        type="button"
        className="flex w-full items-center justify-between px-5 py-4 text-left"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        <span className="font-semibold text-slate-900">{title}</span>
        <ChevronDown
          className={clsx('h-5 w-5 text-slate-600 transition duration-200', open ? 'rotate-180' : '')}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="px-5 pb-5"
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  )
}
