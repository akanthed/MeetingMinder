import {
  ArrowRight,
  CircleCheck,
  Lightbulb,
  MessageSquareMore,
  Target,
  Wrench,
} from 'lucide-react'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/FormControls'
import { WizardLayout } from '../components/WizardLayout'
import { saveLastRoute } from '../lib/storage'
import type { MeetingFormValues } from '../types'

const INTENT_STARTERS = [
  {
    icon: Target,
    label: 'Need a decision',
    value: 'Decide the final API rollout date and assign owners',
  },
  {
    icon: Wrench,
    label: 'Need to unblock an issue',
    value: 'Resolve checkout timeout incident and assign fixes',
  },
  {
    icon: Lightbulb,
    label: 'Need planning alignment',
    value: 'Prioritize Q4 roadmap scope and dependencies',
  },
  {
    icon: MessageSquareMore,
    label: 'Mostly a status update',
    value: 'Weekly status sync on launch progress',
  },
] as const

const EXAMPLES = [
  'Approve campaign brief and launch date',
  'Review migration blockers and mitigation plan',
  'Finalize hiring plan for next quarter',
  'Align on partner onboarding workflow',
] as const

function evaluateTopic(topic: string): {
  score: number
  headline: string
  tone: 'low' | 'mid' | 'high'
} {
  const trimmed = topic.trim()
  if (!trimmed) {
    return {
      score: 0,
      headline: 'Add a subject line to begin quality check.',
      tone: 'low',
    }
  }

  let score = 30

  if (trimmed.length >= 14) score += 20
  if (trimmed.length >= 28) score += 10
  if (/(decide|approve|resolve|finalize|prioritize|plan|review|align|debug)/i.test(trimmed)) {
    score += 25
  }
  if (/(status|sync|update|fyi|catch up)/i.test(trimmed)) {
    score -= 30
  }

  score = Math.max(0, Math.min(100, score))

  if (score >= 75) {
    return {
      score,
      headline: 'Strong brief. This gives the model enough context for accurate scoring.',
      tone: 'high',
    }
  }

  if (score >= 45) {
    return {
      score,
      headline: 'Decent start. Add a clearer action verb or expected outcome.',
      tone: 'mid',
    }
  }

  return {
    score,
    headline: 'Too vague. Rephrase to include objective and decision/action.',
    tone: 'low',
  }
}

function getRewrite(topic: string): string | null {
  const trimmed = topic.trim()
  if (!trimmed) return null

  if (/(status|sync|update|fyi|catch up)/i.test(trimmed)) {
    return `Decide next steps for ${trimmed
      .replace(/status|sync|update|fyi|catch up/gi, '')
      .trim() || 'this topic'} and assign owners`
  }

  if (trimmed.length < 15) {
    return `Clarify expected outcome for "${trimmed}" and define owners`
  }

  return null
}

export function Step1Page() {
  const navigate = useNavigate()
  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useFormContext<MeetingFormValues>()

  const topic = watch('topic')
  const evaluation = evaluateTopic(topic)
  const rewrite = getRewrite(topic)

  useEffect(() => {
    saveLastRoute('/step-1')
  }, [])

  const onContinue = () => {
    navigate('/step-2')
  }

  return (
    <WizardLayout
      step={1}
      title="Write the meeting brief"
      subtitle="Start with one clear subject line. We score quality before meeting logistics."
    >
      <form onSubmit={handleSubmit(onContinue)} className="space-y-8">
        <section className="grid gap-4 md:grid-cols-2">
          {INTENT_STARTERS.map((item) => (
            <button
              key={item.label}
              type="button"
              className="card-interactive card-surface flex items-center gap-3 p-4 text-left"
              onClick={() =>
                setValue('topic', item.value, {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: true,
                })
              }
            >
              <div className="rounded-xl bg-blue-100 p-2 text-blue-700">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 md:text-base">{item.label}</p>
                <p className="text-xs text-slate-600">Use starter</p>
              </div>
            </button>
          ))}
        </section>

        <div className="grid gap-6 md:grid-cols-[1fr,240px]">
          <div className="space-y-3">
            <label
              htmlFor="topic"
              className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500"
            >
              Meeting subject line
            </label>
            <input
              id="topic"
              type="text"
              className="input-base"
              placeholder="e.g. Decide API launch date and owner"
              autoComplete="off"
              {...register('topic', {
                required: 'Add a meeting subject before continuing.',
                validate: {
                  nonWhitespace: (value) =>
                    value.trim().length >= 3 || 'Use at least 3 non-space characters.',
                },
              })}
            />

            <div className="surface-alt">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">Brief quality</p>
                <p className="text-sm font-bold text-slate-700">{evaluation.score}/100</p>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={[
                    'h-full rounded-full transition-all duration-200',
                    evaluation.tone === 'high'
                      ? 'bg-emerald-500'
                      : evaluation.tone === 'mid'
                        ? 'bg-amber-500'
                        : 'bg-rose-500',
                  ].join(' ')}
                  style={{ width: `${evaluation.score}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-slate-700">{evaluation.headline}</p>
              {rewrite ? (
                <button
                  type="button"
                  className="mt-2 text-sm font-semibold text-blue-700 hover:underline"
                  onClick={() =>
                    setValue('topic', rewrite, {
                      shouldDirty: true,
                      shouldTouch: true,
                      shouldValidate: true,
                    })
                  }
                >
                  Rewrite for me
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="pill-option text-xs"
                  onClick={() =>
                    setValue('topic', item, {
                      shouldDirty: true,
                      shouldTouch: true,
                      shouldValidate: true,
                    })
                  }
                >
                  {item}
                </button>
              ))}
            </div>

            {errors.topic ? (
              <p className="text-sm font-medium text-rose-600">{errors.topic.message}</p>
            ) : null}
          </div>

          <aside className="metric-box">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              What good looks like
            </p>
            <ul className="mt-3 space-y-3 text-sm text-slate-700">
              <li className="flex gap-2">
                <CircleCheck className="mt-0.5 h-4 w-4 text-emerald-600" />
                Start with an action: decide, approve, resolve, prioritize.
              </li>
              <li className="flex gap-2">
                <CircleCheck className="mt-0.5 h-4 w-4 text-emerald-600" />
                Include expected outcome: owner, decision, or next step.
              </li>
              <li className="flex gap-2">
                <CircleCheck className="mt-0.5 h-4 w-4 text-emerald-600" />
                Avoid vague terms like "sync" unless truly necessary.
              </li>
            </ul>
          </aside>
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            disabled={topic.trim().length < 3}
          >
            Continue
          </Button>
        </div>
      </form>
    </WizardLayout>
  )
}
