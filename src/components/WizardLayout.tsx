import { motion } from 'framer-motion'
import clsx from 'clsx'
import { CheckCircle2, Compass, Gauge, Layers3 } from 'lucide-react'
import type { PropsWithChildren } from 'react'

interface WizardLayoutProps extends PropsWithChildren {
  step: 1 | 2 | 3
  title: string
  subtitle: string
}

const STEP_ITEMS = [
  { id: 1, label: 'Brief', icon: Compass, tip: 'Define the meeting ask clearly.' },
  { id: 2, label: 'Scope', icon: Layers3, tip: 'Set participants and time cost.' },
  { id: 3, label: 'Readiness', icon: Gauge, tip: 'Check async viability first.' },
] as const

export function WizardLayout({
  step,
  title,
  subtitle,
  children,
}: WizardLayoutProps) {
  const progress = (step / 3) * 100

  return (
    <motion.main
      className="wizard-shell"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -24 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <div className="wizard-frame">
        <aside className="wizard-rail">
          <div className="mb-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Could This Be An Email?
            </p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">Meeting Quality Check</h2>
            <p className="mt-1 text-sm text-slate-600">
              Build a clear request first, then score it against collaboration cost.
            </p>
          </div>

          <div className="mb-5 space-y-2">
            {STEP_ITEMS.map((item) => {
              const isActive = item.id === step
              const isComplete = item.id < step
              const Icon = isComplete ? CheckCircle2 : item.icon

              return (
                <div
                  key={item.id}
                  className={clsx(
                    'flex items-center gap-3 rounded-xl border px-3 py-2.5',
                    isActive
                      ? 'border-blue-300 bg-blue-50'
                      : isComplete
                        ? 'border-emerald-200 bg-emerald-50'
                        : 'border-slate-200 bg-white',
                  )}
                >
                  <div
                    className={clsx(
                      'rounded-lg p-1.5',
                      isActive
                        ? 'bg-blue-100 text-blue-700'
                        : isComplete
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Step {item.id}: {item.label}
                    </p>
                    <p className="text-xs text-slate-600">{item.tip}</p>
                  </div>
                </div>
              )
            })}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                initial={false}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              />
            </div>
          </div>
        </aside>

        <section className="wizard-main">
          <header className="mb-8">
            <div className="mb-3 flex flex-wrap gap-2">
              {[1, 2, 3].map((item) => (
                <span
                  key={item}
                  className={clsx('step-chip', item === step && 'step-chip-active')}
                >
                  Step {item}
                </span>
              ))}
            </div>
            <h1 className="text-[34px] font-bold leading-tight text-slate-900 md:text-[48px]">
              {title}
            </h1>
            <p className="mt-2 max-w-2xl text-base text-slate-600 md:text-lg">{subtitle}</p>
          </header>

          <div>{children}</div>
        </section>
      </div>
    </motion.main>
  )
}
