import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button, ToggleSwitch } from '../components/FormControls'
import { saveLastRoute } from '../lib/storage'
import { WizardLayout } from '../components/WizardLayout'
import type { MeetingFormValues } from '../types'

export function Step3Page() {
  const navigate = useNavigate()
  const { watch, setValue, handleSubmit } = useFormContext<MeetingFormValues>()

  const topic = watch('topic')
  const attendees = watch('attendees')
  const duration = watch('duration')
  const goal = watch('goal')
  const canWait = watch('canWait')
  const docsShared = watch('docsShared')

  useEffect(() => {
    saveLastRoute('/step-3')
  }, [])

  const onAnalyze = () => {
    navigate('/results')
  }

  return (
    <WizardLayout
      step={3}
      title="Additional Context"
      subtitle="Finalize urgency and preparation inputs before analysis."
    >
      <form onSubmit={handleSubmit(onAnalyze)} noValidate>
        <div className="toggle-list">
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

        <aside className="summary-card" aria-label="Review answers">
          <p className="summary-title">Review</p>
          <ul className="summary-list">
            <li>
              <strong>Topic:</strong> {topic || 'Not provided'}
            </li>
            <li>
              <strong>Participants:</strong> {attendees}
            </li>
            <li>
              <strong>Duration:</strong> {duration} minutes
            </li>
            <li>
              <strong>Goal:</strong> {goal ? goal.replace('_', ' ') : 'Not selected'}
            </li>
            <li>
              <strong>Can wait:</strong> {canWait ? 'Yes' : 'No'}
            </li>
            <li>
              <strong>Docs shared:</strong> {docsShared ? 'Yes' : 'No'}
            </li>
          </ul>
        </aside>

        <div className="actions-row">
          <Button
            type="button"
            variant="tertiary"
            leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            onClick={() => navigate('/step-2')}
          >
            Back
          </Button>
          <Button
            type="submit"
            variant="primary"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Show My Score
          </Button>
        </div>
      </form>
    </WizardLayout>
  )
}
