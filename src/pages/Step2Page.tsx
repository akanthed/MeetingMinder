import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Flag,
  Lightbulb,
  Send,
  Wrench,
} from 'lucide-react'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button, SelectorCard } from '../components/FormControls'
import { saveLastRoute } from '../lib/storage'
import { WizardLayout } from '../components/WizardLayout'
import type { MeetingFormValues } from '../types'

const GOAL_OPTIONS = [
  {
    value: 'share_update',
    label: 'Status Update',
    description: 'Share progress with team members.',
    icon: Send,
  },
  {
    value: 'make_decision',
    label: 'Make Decision',
    description: 'Finalize direction and owners.',
    icon: CheckCircle2,
  },
  {
    value: 'brainstorm',
    label: 'Brainstorm',
    description: 'Generate ideas collaboratively.',
    icon: Lightbulb,
  },
  {
    value: 'solve_problem',
    label: 'Solve Problem',
    description: 'Unblock a critical issue quickly.',
    icon: Wrench,
  },
  {
    value: 'build_alignment',
    label: 'Build Alignment',
    description: 'Align stakeholders around a plan.',
    icon: Flag,
  },
  {
    value: 'other',
    label: 'Other',
    description: 'A custom objective not listed above.',
    icon: Brain,
  },
] as const

const DURATION_OPTIONS = [15, 30, 60, 120] as const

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
        message: 'Select the primary meeting goal before continuing.',
      })
      return
    }

    navigate('/step-3')
  }

  const collectiveHours = (attendees * duration) / 60

  return (
    <WizardLayout
      step={2}
      title="Meeting Details"
      subtitle="Set participant count, duration, and primary objective."
    >
      <form onSubmit={handleSubmit(onContinue)} noValidate>
        <div className="field-wrap">
          <label htmlFor="attendees" className="field-label">
            Number of Participants <span className="field-required">*</span>
          </label>
          <div className="range-field">
            <div className="range-meta">
              <span>1 to 50 participants</span>
              <strong className="range-value">{attendees} people</strong>
            </div>
            <input
              id="attendees"
              type="range"
              min={1}
              max={50}
              step={1}
              className="range-track"
              aria-label="Number of participants"
              {...register('attendees', {
                valueAsNumber: true,
                min: 1,
                max: 50,
              })}
            />
          </div>
        </div>

        <div className="field-wrap">
          <p className="field-label">
            Meeting Duration <span className="field-required">*</span>
          </p>
          <div className="duration-grid" role="radiogroup" aria-label="Meeting duration">
            {DURATION_OPTIONS.map((minutes) => (
              <button
                key={minutes}
                type="button"
                role="radio"
                aria-checked={duration === minutes}
                className={`duration-pill ${duration === minutes ? 'duration-pill-selected' : ''}`}
                onClick={() =>
                  setValue('duration', minutes, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
              >
                {minutes === 60 ? '1 hour' : minutes === 120 ? '2 hours' : `${minutes} min`}
              </button>
            ))}
          </div>
        </div>

        <div className="field-wrap">
          <p className="field-label">
            Primary Meeting Goal <span className="field-required">*</span>
          </p>
          <div className="selection-grid">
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
          {errors.goal ? <p className="error-text">{errors.goal.message}</p> : null}
        </div>

        <aside className="summary-card" aria-label="Cost preview">
          <p className="summary-title">Collective Time Cost</p>
          <ul className="summary-list">
            <li>
              <strong>Meeting Duration:</strong> {duration} minutes
            </li>
            <li>
              <strong>Participants:</strong> {attendees} people
            </li>
            <li>
              <strong>Collective Hours:</strong> {collectiveHours.toFixed(1)} hours
            </li>
            <li>
              <strong>Estimated Cost:</strong> ${(collectiveHours * 100).toFixed(0)}
            </li>
          </ul>
        </aside>

        <div className="actions-row">
          <Button
            type="button"
            variant="tertiary"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => navigate('/step-1')}
          >
            Back
          </Button>
          <Button
            type="submit"
            variant="primary"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Next
          </Button>
        </div>
      </form>
    </WizardLayout>
  )
}
