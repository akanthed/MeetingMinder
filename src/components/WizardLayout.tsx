import clsx from 'clsx'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import type { PropsWithChildren } from 'react'

interface WizardLayoutProps extends PropsWithChildren {
  step: 1 | 2 | 3
  title: string
  subtitle: string
}

const STEPS = [
  { id: 1, label: 'Meeting Details' },
  { id: 2, label: 'Participants' },
  { id: 3, label: 'Results' },
] as const

export function WizardLayout({
  step,
  title,
  subtitle,
  children,
}: WizardLayoutProps) {
  return (
    <>
      <header className="gov-header">
        <div className="gov-header-inner">
          <p className="gov-brand">MeetingMinder</p>
          <nav className="gov-nav" aria-label="Primary">
            <a className="gov-nav-link" href="#">
              About
            </a>
            <a className="gov-nav-link" href="#">
              Contact
            </a>
          </nav>
        </div>
        <p className="gov-tagline">Helping organizations make smarter meeting decisions</p>
      </header>

      <motion.main
        id="main-content"
        className="portal-page"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <div className="content-wrap">
          <div className="content-column">
            <section className="stepper-wrap" aria-label="Progress">
              <p className="stepper-meta">Current: Step {step} of 3</p>
              <div className="stepper-track">
                {STEPS.map((item, index) => {
                  const isComplete = item.id < step
                  const isActive = item.id === step

                  return (
                    <div key={item.id} className="stepper-node">
                      <div className="flex items-center">
                        {index > 0 ? (
                          <span
                            className={clsx(
                              'stepper-line',
                              STEPS[index - 1].id < step && 'stepper-line-complete',
                            )}
                            aria-hidden="true"
                          />
                        ) : null}
                        <span
                          className={clsx(
                            'stepper-dot',
                            isComplete && 'stepper-dot-complete',
                            isActive && 'stepper-dot-active',
                          )}
                          aria-current={isActive ? 'step' : undefined}
                        >
                          {isComplete ? <Check className="h-5 w-5" aria-hidden="true" /> : item.id}
                        </span>
                        {index < STEPS.length - 1 ? (
                          <span
                            className={clsx(
                              'stepper-line',
                              item.id < step && 'stepper-line-complete',
                            )}
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <p className="stepper-label">{item.label}</p>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="portal-card" aria-label={title}>
              <h1 className="section-title">{title}</h1>
              <p className="section-subtitle">{subtitle}</p>
              {children}
            </section>
          </div>
        </div>
      </motion.main>
    </>
  )
}
