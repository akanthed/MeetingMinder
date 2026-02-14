import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { Check, ChevronDown } from 'lucide-react'
import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'ghost'
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

const BUTTON_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'btn btn-primary',
  secondary: 'btn btn-secondary',
  tertiary: 'btn btn-tertiary',
  ghost: 'btn btn-tertiary',
}

export function Button({
  variant = 'primary',
  className,
  leftIcon,
  rightIcon,
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={clsx(BUTTON_CLASSES[variant], className)} {...props}>
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  )
}

interface SelectorCardProps {
  icon: LucideIcon
  label: string
  description: string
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut', delay: index * 0.03 }}
      className={clsx('selection-card', selected && 'selection-card-selected')}
      aria-pressed={selected}
      onClick={onClick}
    >
      {selected ? (
        <span className="selection-check" aria-hidden="true">
          <Check />
        </span>
      ) : null}
      <Icon className="selection-icon" aria-hidden="true" />
      <p className="selection-title">{label}</p>
      <p className="selection-desc">{description}</p>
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
    <div className="toggle-row">
      <div>
        <p className="toggle-label">{label}</p>
        <p className="toggle-sub">{checked ? 'Yes' : 'No'}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={clsx('toggle-track', checked && 'toggle-track-on')}
        onClick={() => onChange(!checked)}
      >
        <span className={clsx('toggle-thumb', checked && 'toggle-thumb-on')} />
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
    <section className="template-panel">
      <button
        type="button"
        className="collapsible-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        <span>{title}</span>
        <ChevronDown
          className={clsx('h-5 w-5 transition-transform duration-200', open && 'rotate-180')}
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
