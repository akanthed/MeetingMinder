import { ArrowLeft, ArrowRight, Brain, CircleCheckBig, PenTool, Send, Users } from 'lucide-react'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button, SelectorCard } from '../components/FormControls'
import { WizardLayout } from '../components/WizardLayout'
import { saveLastRoute } from '../lib/storage'
import type { MeetingFormValues } from '../types'

const GOAL_OPTIONS = [
  {
    value: 'share_update',
    label: 'Share update',
    description: 'Broadcast progress and next steps.',
    icon: Send,
  },
  {
    value: 'make_decision',
    label: 'Make decision',
    description: 'Select one option and lock ownership.',
    icon: CircleCheckBig,
  },
  {
    value: 'brainstorm',
    label: 'Brainstorm',
    description: 'Generate ideas and shape direction.',
    icon: Brain,
  },
  {
    value: 'solve_problem',
    label: 'Solve problem',
    description: 'Unblock a known issue quickly.',
    icon: PenTool,
  },
] as const

const DURATION_OPTIONS = [15, 30, 45, 60, 90] as const

export function Step2Page() {
  const navigate = useNavigate()
  const {
    register,
    watch,
    setValue,
    clearErrors,
    setError,
    handleSubmit,
    formState: { errors },
  } = useFormContext<MeetingFormValues>()

  const goal = watch('goal')
  const attendees = watch('attendees')
  const duration = watch('duration')

  useEffect(() => {
    saveLastRoute('/step-2')
  }, [])

  const onContinue = () => {
    if (!goal) {
      setError('goal', {
        type: 'manual',
        message: 'Choose the primary objective before continuing.',
      })
      return
    }

    navigate('/step-3')
  }

  const collectiveHours = (attendees * duration) / 60
  const estimatedCost = collectiveHours * 100

  return (
    <WizardLayout
      step={2}
      title="Set meeting scope"
      subtitle="Define why the meeting exists and how much team time it will consume."
    >
      <form onSubmit={handleSubmit(onContinue)} className="space-y-8">
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
            Primary objective
          </legend>
          <div className="grid gap-3 md:grid-cols-2">
            {GOAL_OPTIONS.map((option, index) => (
              <SelectorCard
                key={option.value}
                icon={option.icon}
                label={option.label}
                description={option.description}
                selected={goal === option.value}
                index={index}
                onClick={() => {
                  clearErrors('goal')
                  setValue('goal', option.value, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }}
              />
            ))}
          </div>
          {errors.goal ? <p className="text-sm font-medium text-rose-600">{errors.goal.message}</p> : null}
        </fieldset>

        <div className="grid gap-6 md:grid-cols-[1fr,240px]">
          <div className="space-y-6">
            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
                Attendee count
              </legend>
              <div className="card-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="inline-flex items-center gap-2 text-sm text-slate-600">
                    <Users className="h-4 w-4" />
                    People involved
                  </p>
                  <p className="text-2xl font-bold tabular-nums text-slate-900">{attendees}</p>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  step={1}
                  className="range-slider w-full"
                  aria-label="Attendee count"
                  {...register('attendees', {
                    valueAsNumber: true,
                    min: 1,
                    max: 15,
                  })}
                />
                <div className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>1</span>
                  <span>8</span>
                  <span>15</span>
                </div>
              </div>
            </fieldset>

            <fieldset className="space-y-3">
              <legend className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
                Planned duration
              </legend>
              <div className="grid grid-cols-3 gap-2 md:grid-cols-5">
                {DURATION_OPTIONS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    className={[
                      'pill-option text-center',
                      duration === minutes && 'pill-option-active',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() =>
                      setValue('duration', minutes, {
                        shouldDirty: true,
                        shouldTouch: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    {minutes}m
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <aside className="metric-box space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Live time cost
            </p>
            <div>
              <p className="text-xs text-slate-500">Collective time</p>
              <p className="text-2xl font-bold tabular-nums text-slate-900">
                {collectiveHours.toFixed(1)}h
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Estimated cost</p>
              <p className="text-xl font-semibold tabular-nums text-slate-900">
                ${estimatedCost.toFixed(0)}
              </p>
            </div>
            <p className="text-xs text-slate-500">Assumes blended labor rate of $100/hour.</p>
          </aside>
        </div>

        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => navigate('/step-1')}
          >
            Back
          </Button>
          <Button
            type="submit"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Continue
          </Button>
        </div>
      </form>
    </WizardLayout>
  )
}
