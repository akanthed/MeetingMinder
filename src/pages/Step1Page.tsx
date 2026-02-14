import { ArrowRight, Info } from 'lucide-react'
import { useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/FormControls'
import { WizardLayout } from '../components/WizardLayout'
import { saveLastRoute } from '../lib/storage'
import type { MeetingFormValues } from '../types'

const TOPIC_EXAMPLES = [
  'Finalize Q4 budget allocation',
  'Debug production outage response plan',
  'Approve campaign launch timeline and owners',
] as const

export function Step1Page() {
  const navigate = useNavigate()
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useFormContext<MeetingFormValues>()

  const topic = watch('topic')

  useEffect(() => {
    saveLastRoute('/step-1')
  }, [])

  const onContinue = () => {
    navigate('/step-2')
  }

  return (
    <WizardLayout
      step={1}
      title="What's the meeting about?"
      subtitle="Enter the exact topic from your calendar invite so we can assess it accurately."
    >
      <form onSubmit={handleSubmit(onContinue)} noValidate>
        <div className="field-wrap">
          <label htmlFor="topic" className="field-label">
            Meeting Topic or Purpose <span className="field-required">*</span>
          </label>
          <input
            id="topic"
            type="text"
            className={`input-field ${errors.topic ? 'input-field-error' : ''}`}
            placeholder="e.g., Weekly team status update"
            autoComplete="off"
            {...register('topic', {
              required: 'Please enter a meeting topic before continuing.',
              validate: {
                nonWhitespace: (value) =>
                  value.trim().length >= 3 || 'Topic must contain at least 3 non-space characters.',
              },
            })}
          />
          <p className="helper-text">
            <Info className="mr-1 inline h-4 w-4" aria-hidden="true" />
            Tip: Copy directly from your calendar invite for best accuracy.
          </p>
          {errors.topic ? <p className="error-text">{errors.topic.message}</p> : null}
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Examples
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {TOPIC_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="duration-pill"
                onClick={() =>
                  setValue('topic', example, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <div className="actions-row">
          <span aria-hidden="true" />
          <Button
            type="submit"
            variant="primary"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            disabled={topic.trim().length < 3}
          >
            Next
          </Button>
        </div>
      </form>
    </WizardLayout>
  )
}
