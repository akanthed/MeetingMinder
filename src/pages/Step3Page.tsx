import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Mail,
  MessageSquareMore,
  Video,
} from 'lucide-react'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button, SelectorCard, ToggleSwitch } from '../components/FormControls'
import { WizardLayout } from '../components/WizardLayout'
import { saveLastRoute } from '../lib/storage'
import type { MeetingFormValues } from '../types'

const ASYNC_OPTIONS = [
  {
    value: 'slack',
    label: 'Slack thread',
    description: 'Fast context sharing with threaded follow-up.',
    icon: MessageSquareMore,
  },
  {
    value: 'email',
    label: 'Structured email',
    description: 'Concise recap with clear owners and deadlines.',
    icon: Mail,
  },
  {
    value: 'video',
    label: 'Async video',
    description: 'Record a walkthrough and gather comments.',
    icon: Video,
  },
  {
    value: 'doc',
    label: 'Shared document',
    description: 'Capture context and decisions in one place.',
    icon: FileText,
  },
] as const

export function Step3Page() {
  const navigate = useNavigate()
  const { watch, setValue, handleSubmit } = useFormContext<MeetingFormValues>()

  const asyncOption = watch('asyncOption')
  const canWait = watch('canWait')
  const docsShared = watch('docsShared')
  const attendees = watch('attendees')
  const duration = watch('duration')

  useEffect(() => {
    saveLastRoute('/step-3')
  }, [])

  const onShowResults = () => {
    navigate('/results')
  }

  return (
    <WizardLayout
      step={3}
      title="Check async readiness"
      subtitle="Before scoring, define your fallback channel and delivery readiness."
    >
      <form onSubmit={handleSubmit(onShowResults)} className="space-y-8">
        <fieldset className="space-y-3">
          <legend className="text-sm font-semibold uppercase tracking-[0.14em] text-slate-500">
            Preferred fallback channel
          </legend>
          <div className="grid gap-3 md:grid-cols-2">
            {ASYNC_OPTIONS.map((option, index) => (
              <SelectorCard
                key={option.value}
                icon={option.icon}
                label={option.label}
                description={option.description}
                selected={asyncOption === option.value}
                index={index}
                onClick={() =>
                  setValue('asyncOption', option.value, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
              />
            ))}
          </div>
        </fieldset>

        <div className="grid gap-6 md:grid-cols-[1fr,240px]">
          <div className="space-y-3">
            <ToggleSwitch
              label="Can this wait until later?"
              checked={canWait}
              onChange={(next) =>
                setValue('canWait', next, {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: true,
                })
              }
            />
            <ToggleSwitch
              label="Will docs be shared beforehand?"
              checked={docsShared}
              onChange={(next) =>
                setValue('docsShared', next, {
                  shouldDirty: true,
                  shouldTouch: true,
                  shouldValidate: true,
                })
              }
            />
          </div>

          <aside className="metric-box">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Quick recap
            </p>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li>
                <span className="font-semibold text-slate-900">Attendees:</span> {attendees}
              </li>
              <li>
                <span className="font-semibold text-slate-900">Duration:</span> {duration} minutes
              </li>
              <li>
                <span className="font-semibold text-slate-900">Fallback:</span> {asyncOption}
              </li>
              <li>
                <span className="font-semibold text-slate-900">Can wait:</span>{' '}
                {canWait ? 'Yes' : 'No'}
              </li>
            </ul>
          </aside>
        </div>

        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => navigate('/step-2')}
          >
            Back
          </Button>
          <Button
            type="submit"
            pulse
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Show My Score
          </Button>
        </div>
      </form>
    </WizardLayout>
  )
}
