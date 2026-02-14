import confetti from 'canvas-confetti'
import { animate, motion } from 'framer-motion'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Copy,
  FileDown,
  FileText,
  Link2,
  LoaderCircle,
  Mail,
  MessageSquareMore,
  RotateCcw,
  TriangleAlert,
  Video,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, CollapsibleSection } from '../components/FormControls'
import { exportMeetingAssessmentPdf } from '../lib/pdfReport'
import { createMeetingAnalysis } from '../lib/scoring'
import {
  clearDraftValues,
  findAnalysisById,
  saveAnalysis,
  saveLastRoute,
} from '../lib/storage'
import { DEFAULT_FORM_VALUES, type MeetingAnalysis, type MeetingFormValues } from '../types'

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(value: string): string | null {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
    const padding = normalized.length % 4
    const withPadding = padding ? `${normalized}${'='.repeat(4 - padding)}` : normalized

    const binary = atob(withPadding)
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return null
  }
}

function encodeAnalysisPayload(analysis: MeetingAnalysis): string {
  return toBase64Url(JSON.stringify(analysis))
}

function decodeAnalysisPayload(payload: string): MeetingAnalysis | null {
  const raw = fromBase64Url(payload)
  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as MeetingAnalysis
  } catch {
    return null
  }
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? String(score) : score.toFixed(1)
}

function getVerdictMeta(score: number): {
  title: string
  tone: string
  chip: string
  icon: typeof CheckCircle2
  band: string
} {
  if (score <= 30) {
    return {
      title: "Don't Meet",
      tone: 'text-rose-700',
      chip: 'bg-rose-100 text-rose-700 border-rose-200',
      icon: XCircle,
      band: 'from-rose-50 to-rose-100',
    }
  }

  if (score <= 60) {
    return {
      title: 'Maybe Reconsider',
      tone: 'text-amber-700',
      chip: 'bg-amber-100 text-amber-700 border-amber-200',
      icon: TriangleAlert,
      band: 'from-amber-50 to-amber-100',
    }
  }

  return {
    title: 'Meeting Makes Sense',
    tone: 'text-emerald-700',
    chip: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
    band: 'from-emerald-50 to-emerald-100',
  }
}

function renderMethodIcon(method: MeetingAnalysis['recommendation']['method']) {
  if (method === 'slack') return <MessageSquareMore className="h-6 w-6" />
  if (method === 'email') return <Mail className="h-6 w-6" />
  if (method === 'video') return <Video className="h-6 w-6" />
  return <FileText className="h-6 w-6" />
}

function ResultsSkeleton() {
  return (
    <main className="min-h-screen px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl animate-pulse space-y-4">
        <div className="h-64 rounded-3xl bg-slate-200" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-52 rounded-3xl bg-slate-200" />
          <div className="h-52 rounded-3xl bg-slate-200" />
        </div>
        <div className="h-40 rounded-3xl bg-slate-200" />
      </div>
    </main>
  )
}

export function ResultsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { getValues, reset } = useFormContext<MeetingFormValues>()

  const [analysis, setAnalysis] = useState<MeetingAnalysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [missingResult, setMissingResult] = useState(false)
  const [displayScore, setDisplayScore] = useState(0)
  const [templateOpen, setTemplateOpen] = useState(true)
  const [whyOpen, setWhyOpen] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'shared'>('idle')
  const [pdfState, setPdfState] = useState<'idle' | 'generating' | 'downloaded' | 'error'>(
    'idle',
  )
  const [pdfProgress, setPdfProgress] = useState(0)
  const [pdfMessage, setPdfMessage] = useState<string | null>(null)

  const firedConfettiId = useRef<string | null>(null)
  const resultId = searchParams.get('id')
  const encodedPayload = searchParams.get('data')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (resultId) {
        const fromStorage = findAnalysisById(resultId)
        if (fromStorage) {
          setMissingResult(false)
          setAnalysis(fromStorage)
          setLoading(false)
          return
        }

        if (encodedPayload) {
          const fromPayload = decodeAnalysisPayload(encodedPayload)
          if (fromPayload && fromPayload.id === resultId) {
            saveAnalysis(fromPayload)
            setMissingResult(false)
            setAnalysis(fromPayload)
            setLoading(false)
            return
          }
        }

        setMissingResult(true)
        setLoading(false)
        return
      }

      const fresh = createMeetingAnalysis(getValues())
      const payload = encodeAnalysisPayload(fresh)
      saveAnalysis(fresh)
      saveLastRoute('/step-3')
      setSearchParams({ id: fresh.id, data: payload }, { replace: true })
      setMissingResult(false)
      setAnalysis(fresh)
      setLoading(false)
    }, 280)

    return () => window.clearTimeout(timer)
  }, [encodedPayload, getValues, resultId, setSearchParams])

  useEffect(() => {
    if (!analysis) {
      return
    }

    const controls = animate(0, analysis.score, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplayScore(Number(latest.toFixed(1))),
    })

    return () => controls.stop()
  }, [analysis])

  useEffect(() => {
    if (!analysis || analysis.score < 70 || firedConfettiId.current === analysis.id) {
      return
    }

    firedConfettiId.current = analysis.id
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.62 },
      colors: ['#2563EB', '#0F766E', '#B45309'],
      scalar: 0.9,
    })
  }, [analysis])

  const verdict = useMemo(
    () => (analysis ? getVerdictMeta(analysis.score) : null),
    [analysis],
  )

  const templateText = useMemo(() => {
    if (!analysis) return ''
    return analysis.template.replace(/\[topic\]/g, analysis.values.topic || 'this topic')
  }, [analysis])

  const handleAnalyzeAnother = () => {
    clearDraftValues()
    reset(DEFAULT_FORM_VALUES)
    saveLastRoute('/step-1')
    navigate('/step-1')
  }

  const handleCopyTemplate = async () => {
    if (!templateText) return

    try {
      await navigator.clipboard.writeText(templateText)
      setCopyState('copied')
    } catch {
      setCopyState('error')
    }

    window.setTimeout(() => setCopyState('idle'), 1600)
  }

  const handleShare = async () => {
    if (!analysis) return

    const existingPayload = searchParams.get('data')
    const payload = existingPayload ?? encodeAnalysisPayload(analysis)
    const url = `${window.location.origin}/results?id=${analysis.id}&data=${payload}`

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Meeting Analysis Result',
          text: `Meeting score: ${formatScore(analysis.score)}/100`,
          url,
        })
        setShareState('shared')
      } else {
        await navigator.clipboard.writeText(url)
        setShareState('copied')
      }
    } catch {
      await navigator.clipboard.writeText(url)
      setShareState('copied')
    }

    window.setTimeout(() => setShareState('idle'), 1500)
  }

  const handleExportPdf = async () => {
    if (!analysis || pdfState === 'generating') return

    setPdfState('generating')
    setPdfProgress(12)
    setPdfMessage(null)

    const progressTimer = window.setInterval(() => {
      setPdfProgress((current) => (current >= 88 ? current : current + 8))
    }, 110)

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 90))
      const result = exportMeetingAssessmentPdf({
        analysis,
        preparedBy: 'Anonymous User',
        websiteUrl: window.location.origin,
      })

      window.clearInterval(progressTimer)
      setPdfProgress(100)
      setPdfState('downloaded')
      setPdfMessage(`Report downloaded (${Math.round(result.fileSizeBytes / 1024)} KB)`)
    } catch {
      window.clearInterval(progressTimer)
      setPdfState('error')
      setPdfProgress(0)
      setPdfMessage('Unable to generate report. Please try again.')
    } finally {
      window.setTimeout(() => {
        setPdfState('idle')
        setPdfProgress(0)
      }, 1600)
      window.setTimeout(() => setPdfMessage(null), 2400)
    }
  }

  if (loading) return <ResultsSkeleton />

  if (missingResult || !analysis || !verdict) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-6 md:px-8">
        <section className="card-surface w-full max-w-xl p-8 text-center">
          <h1 className="text-3xl font-bold text-slate-900">Result unavailable</h1>
          <p className="mt-3 text-slate-600">
            This result could not be recovered. Run a new analysis to continue.
          </p>
          <div className="mt-6 flex justify-center">
            <Button type="button" onClick={handleAnalyzeAnother}>
              Analyze Another Meeting
            </Button>
          </div>
        </section>
      </main>
    )
  }

  const VerdictIcon = verdict.icon
  const collectiveHours = (analysis.values.attendees * analysis.values.duration) / 60

  return (
    <motion.main
      className="min-h-screen px-4 pb-10 pt-4 md:px-8 md:pt-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleExportPdf}
            leftIcon={
              pdfState === 'generating' ? (
                <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileDown className="h-4 w-4" aria-hidden="true" />
              )
            }
            disabled={pdfState === 'generating'}
          >
            {pdfState === 'generating' ? 'Generating report...' : 'Export PDF Report'}
          </Button>
        </div>

        {pdfState === 'generating' ? (
          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-blue-500 transition-all duration-150"
              style={{ width: `${pdfProgress}%` }}
            />
          </div>
        ) : null}

        <section className={`card-surface overflow-hidden bg-gradient-to-br ${verdict.band}`}>
          <div className="grid gap-6 p-6 md:grid-cols-[1fr,300px] md:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Meeting Decision Memo
              </p>
              <p className="mt-2 text-[82px] font-bold leading-none tabular-nums text-slate-900 md:text-[110px]" aria-live="polite">
                {formatScore(displayScore)}
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-700">{formatScore(analysis.score)}/100</p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold bg-white/80">
                <VerdictIcon className={`h-4 w-4 ${verdict.tone}`} />
                <span className={verdict.tone}>{verdict.title}</span>
              </div>
            </div>

            <aside className="metric-box">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                <BarChart3 className="h-4 w-4" />
                Time Impact
              </p>
              <dl className="mt-3 space-y-3 text-sm">
                <div>
                  <dt className="text-slate-500">Collective time cost</dt>
                  <dd className="text-xl font-bold tabular-nums text-slate-900">{collectiveHours.toFixed(1)}h</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Potential time saved</dt>
                  <dd className="text-lg font-semibold tabular-nums text-slate-900">
                    {analysis.recommendation.timeSavedHours.toFixed(1)}h
                  </dd>
                </div>
                {analysis.recommendation.costSaved ? (
                  <div>
                    <dt className="text-slate-500">Potential cost saved</dt>
                    <dd className="text-lg font-semibold tabular-nums text-emerald-700">
                      ${analysis.recommendation.costSaved.toLocaleString()}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </aside>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="card-surface p-5 md:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Recommendation</p>
            <div className="mt-3 flex items-start gap-3">
              <div className="rounded-xl bg-blue-100 p-2.5 text-blue-700">
                {renderMethodIcon(analysis.recommendation.method)}
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900">{analysis.recommendation.title}</p>
                <p className="mt-1 text-sm text-slate-600">{analysis.recommendation.detail}</p>
              </div>
            </div>
          </section>

          <section className="card-surface p-5 md:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Top Factors</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {analysis.factors.slice(0, 4).map((factor, index) => (
                <li key={`${factor.label}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <span>{factor.label}</span>{' '}
                  <span className="font-semibold text-slate-900">
                    ({factor.delta > 0 ? '+' : ''}
                    {factor.delta})
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-3">
          <CollapsibleSection
            id="template-panel"
            title="Ready-To-Use Template"
            open={templateOpen}
            onToggle={() => setTemplateOpen((current) => !current)}
          >
            <div className="space-y-3">
              <div className="template-box">
                <pre className="whitespace-pre-wrap">
                  <code>{templateText}</code>
                </pre>
              </div>
              <Button
                type="button"
                variant="secondary"
                leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
                onClick={handleCopyTemplate}
              >
                {copyState === 'idle' ? 'Copy Template' : copyState === 'copied' ? 'Copied' : 'Copy failed'}
              </Button>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            id="why-panel"
            title="Why this score?"
            open={whyOpen}
            onToggle={() => setWhyOpen((current) => !current)}
          >
            <div className="space-y-4 text-sm text-slate-700">
              <ul className="list-disc space-y-2 pl-5">
                {analysis.factors.map((factor, index) => (
                  <li key={`${factor.label}-${index}`}>
                    {factor.label}{' '}
                    <span className="font-semibold">
                      ({factor.delta > 0 ? '+' : ''}
                      {factor.delta})
                    </span>
                  </li>
                ))}
              </ul>

              {analysis.redFlags.length > 0 ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-rose-700">
                    <AlertTriangle className="h-4 w-4" /> Red flags
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-rose-700">
                    {analysis.redFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </CollapsibleSection>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            onClick={handleAnalyzeAnother}
          >
            Analyze Another Meeting
          </Button>
          <Button
            type="button"
            variant="secondary"
            leftIcon={<Link2 className="h-4 w-4" aria-hidden="true" />}
            onClick={handleShare}
          >
            {shareState === 'idle' ? 'Share Results' : shareState === 'copied' ? 'Link Copied' : 'Shared'}
          </Button>
        </div>
      </div>

      {pdfMessage ? (
        <div className="fixed right-4 top-4 z-50 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 shadow-lg">
          {pdfMessage}
        </div>
      ) : null}
    </motion.main>
  )
}
