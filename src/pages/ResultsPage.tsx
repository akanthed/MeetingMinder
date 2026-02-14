import confetti from 'canvas-confetti'
import { animate, motion } from 'framer-motion'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileDown,
  FileText,
  Link2,
  LoaderCircle,
  MessageSquare,
  RotateCcw,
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

function getGoalLabel(goal: MeetingFormValues['goal']): string {
  if (goal === 'share_update') return 'Share update'
  if (goal === 'make_decision') return 'Make decision'
  if (goal === 'brainstorm') return 'Brainstorm'
  if (goal === 'solve_problem') return 'Solve problem'
  if (goal === 'build_alignment') return 'Build alignment'
  if (goal === 'other') return 'Other'
  return 'Not specified'
}

function getVerdictMeta(score: number): {
  label: string
  icon: typeof CheckCircle2
  heroClass: string
  textColor: string
} {
  if (score <= 30) {
    return {
      label: "Don't Meet",
      icon: XCircle,
      heroClass: 'score-hero-low',
      textColor: '#D32F2F',
    }
  }

  if (score <= 60) {
    return {
      label: 'Maybe Reconsider',
      icon: AlertTriangle,
      heroClass: 'score-hero-mid',
      textColor: '#D97706',
    }
  }

  return {
    label: 'Meeting Makes Sense',
    icon: CheckCircle2,
    heroClass: 'score-hero-high',
    textColor: '#00A654',
  }
}

function getScoreClassification(score: number): string {
  if (score <= 30) return 'NOT RECOMMENDED'
  if (score <= 60) return 'REQUIRES JUSTIFICATION'
  return 'APPROVED'
}

function buildFactorTable(analysis: MeetingAnalysis): Array<{
  factor: string
  value: string
  impact: number
}> {
  const { values } = analysis
  const rows: Array<{ factor: string; value: string; impact: number }> = []

  const topicPenalty = /(status|sync|fyi|heads\s*up)/i.test(values.topic) ? -30 : 0
  const attendeeImpact = values.attendees > 8 ? -20 : values.attendees > 5 ? -10 : values.attendees <= 3 ? 15 : 0
  const durationImpact = values.duration > 60 ? -15 : values.duration <= 30 ? 10 : 0
  const goalImpact: Record<MeetingFormValues['goal'], number> = {
    '': 0,
    share_update: -25,
    make_decision: 25,
    brainstorm: 20,
    solve_problem: 20,
    build_alignment: 0,
    other: 0,
  }

  rows.push({
    factor: 'Topic Signal',
    value: topicPenalty < 0 ? 'Status/sync language detected' : 'No status/sync penalty',
    impact: topicPenalty,
  })
  rows.push({
    factor: 'Participant Count',
    value: `${values.attendees}`,
    impact: attendeeImpact,
  })
  rows.push({
    factor: 'Meeting Duration',
    value: `${values.duration} min`,
    impact: durationImpact,
  })
  rows.push({
    factor: 'Primary Objective',
    value: getGoalLabel(values.goal),
    impact: goalImpact[values.goal],
  })
  rows.push({
    factor: 'Pre-meeting Documentation',
    value: values.docsShared ? 'Yes' : 'No',
    impact: values.docsShared ? 10 : -20,
  })
  rows.push({
    factor: 'Time Sensitivity',
    value: values.canWait ? 'Can wait' : 'Cannot wait',
    impact: values.canWait ? -15 : 0,
  })

  return rows
}

function getRecommendationIcon(method: MeetingAnalysis['recommendation']['method']) {
  if (method === 'meeting') return CheckCircle2
  if (method === 'video') return Video
  if (method === 'doc') return FileText
  return MessageSquare
}

function formatImpact(value: number): string {
  if (value > 0) return `+${value} pts`
  if (value < 0) return `${value} pts`
  return '0 pts'
}

function getRationale(score: number, analysis: MeetingAnalysis): string {
  const goal = getGoalLabel(analysis.values.goal).toLowerCase()

  if (score <= 30) {
    return `This request is likely better handled asynchronously. The current setup indicates high coordination overhead relative to the ${goal} objective.`
  }

  if (score <= 60) {
    return `This request is borderline for a live meeting. A short async brief first can reduce total meeting time while preserving decision quality.`
  }

  return `This request aligns with efficient meeting criteria. Proceed with a tight agenda, clear owners, and explicit follow-up actions.`
}

function getStrengths(rows: Array<{ factor: string; value: string; impact: number }>): string[] {
  const strengths = rows
    .filter((row) => row.impact > 0)
    .sort((a, b) => b.impact - a.impact)
    .map((row) => `${row.factor}: ${row.value} (${formatImpact(row.impact)})`)

  if (strengths.length === 0) {
    return ['No strong efficiency indicators detected from current inputs.']
  }

  return strengths.slice(0, 3)
}

function getConcerns(rows: Array<{ factor: string; value: string; impact: number }>): string[] {
  const concerns = rows
    .filter((row) => row.impact < 0)
    .sort((a, b) => a.impact - b.impact)
    .map((row) => `${row.factor}: ${row.value} (${formatImpact(row.impact)})`)

  if (concerns.length === 0) {
    return ['No major risk factors detected from current inputs.']
  }

  return concerns.slice(0, 3)
}

function ResultsSkeleton() {
  return (
    <main className="results-shell">
      <div className="content-wrap">
        <div className="skeleton h-14 w-44" />
        <div className="skeleton mt-4 h-72 w-full" />
        <div className="skeleton mt-4 h-48 w-full" />
        <div className="skeleton mt-4 h-64 w-full" />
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
    }, 320)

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
      particleCount: 70,
      spread: 65,
      startVelocity: 28,
      scalar: 0.85,
      origin: { y: 0.62 },
      colors: ['#0A4A82', '#00A654', '#FDB81E'],
    })
  }, [analysis])

  const verdict = useMemo(
    () => (analysis ? getVerdictMeta(analysis.score) : null),
    [analysis],
  )

  const factorRows = useMemo(() => (analysis ? buildFactorTable(analysis) : []), [analysis])

  const strengths = useMemo(() => getStrengths(factorRows), [factorRows])
  const concerns = useMemo(() => getConcerns(factorRows), [factorRows])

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

    window.setTimeout(() => setCopyState('idle'), 1800)
  }

  const handleShare = async () => {
    if (!analysis) return

    const existingPayload = searchParams.get('data')
    const payload = existingPayload ?? encodeAnalysisPayload(analysis)
    const url = `${window.location.origin}/results?id=${analysis.id}&data=${payload}`

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({
          title: 'Meeting Necessity Assessment',
          text: `Assessment score: ${formatScore(analysis.score)}/100`,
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

    window.setTimeout(() => setShareState('idle'), 1600)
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
      await new Promise((resolve) => window.setTimeout(resolve, 80))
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
      setPdfProgress(0)
      setPdfState('error')
      setPdfMessage('Unable to generate report. Please try again.')
    } finally {
      window.setTimeout(() => {
        setPdfState('idle')
        setPdfProgress(0)
      }, 1800)
      window.setTimeout(() => setPdfMessage(null), 2500)
    }
  }

  if (loading) return <ResultsSkeleton />

  if (missingResult || !analysis || !verdict) {
    return (
      <main className="results-shell">
        <div className="content-wrap">
          <section className="portal-card text-center">
            <h1 className="section-title">Result unavailable</h1>
            <p className="section-subtitle">
              This assessment could not be recovered. Run a new analysis to continue.
            </p>
            <div className="mt-6 flex justify-center">
              <Button type="button" onClick={handleAnalyzeAnother}>
                Analyze Another Meeting
              </Button>
            </div>
          </section>
        </div>
      </main>
    )
  }

  const VerdictIcon = verdict.icon
  const RecommendationIcon = getRecommendationIcon(analysis.recommendation.method)
  const collectiveHours = (analysis.values.attendees * analysis.values.duration) / 60
  const estimatedCost = collectiveHours * 100
  const scoreClass = getScoreClassification(analysis.score)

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
        className="results-shell"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <div className="content-wrap">
          <div className="results-head-actions">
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
            <div className="top-loading" aria-label="Generating report">
              <div className="top-loading-bar" style={{ width: `${pdfProgress}%` }} />
            </div>
          ) : null}

          <section
            className={`score-hero ${verdict.heroClass}`}
            style={{ minHeight: '40vh' }}
            aria-label="Assessment score"
          >
            <p className="score-label">ASSESSMENT</p>
            <p className="score-value" aria-live="polite">
              {formatScore(displayScore)}
            </p>
            <div className="score-divider" aria-hidden="true" />
            <p className="score-denominator">100</p>
            <p className="mt-3 text-sm font-semibold" style={{ color: verdict.textColor }}>
              {scoreClass}
            </p>
            <div className="score-verdict" style={{ color: verdict.textColor }}>
              <VerdictIcon className="h-8 w-8" aria-hidden="true" />
              <span>{verdict.label}</span>
            </div>
          </section>

          <section className="recommend-card">
            <p className="text-sm font-semibold uppercase tracking-[0.08em]" style={{ color: 'var(--text-secondary)' }}>
              Recommendation
            </p>
            <div className="mt-4 flex items-start gap-3">
              <RecommendationIcon className="h-6 w-6" style={{ color: 'var(--brand)' }} aria-hidden="true" />
              <div>
                <p className="text-2xl font-semibold">{analysis.recommendation.title}</p>
                <p className="mt-2 text-base" style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {getRationale(analysis.score, analysis)}
                </p>
                <p className="mt-3 text-base" style={{ color: 'var(--text-primary)' }}>
                  Save {analysis.recommendation.timeSavedHours.toFixed(1)} hours of collective time
                  {analysis.recommendation.costSaved
                    ? ` (≈ $${analysis.recommendation.costSaved.toLocaleString()} saved)`
                    : ''}
                  .
                </p>
              </div>
            </div>
          </section>

          <div className="analysis-table-wrap">
            <table className="analysis-table" aria-label="Assessment factor breakdown">
              <thead>
                <tr>
                  <th scope="col">Factor</th>
                  <th scope="col">Value</th>
                  <th scope="col">Impact</th>
                </tr>
              </thead>
              <tbody>
                {factorRows.map((row) => (
                  <tr key={`${row.factor}-${row.value}`}>
                    <td>{row.factor}</td>
                    <td>{row.value}</td>
                    <td
                      className={
                        row.impact > 0
                          ? 'impact-positive'
                          : row.impact < 0
                            ? 'impact-negative'
                            : 'impact-neutral'
                      }
                    >
                      {formatImpact(row.impact)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="stats-grid">
            <article className="stat-box">
              <p className="stat-label">Collective Time Cost</p>
              <p className="stat-value">{collectiveHours.toFixed(1)}h</p>
              <p className="stat-context">
                ({analysis.values.attendees} people × {analysis.values.duration} minutes)
              </p>
            </article>
            <article className="stat-box">
              <p className="stat-label">Estimated Monetary Cost</p>
              <p className="stat-value">${estimatedCost.toFixed(0)}</p>
              <p className="stat-context">Based on $100/hour labor rate</p>
            </article>
            <article className="stat-box">
              <p className="stat-label">Efficiency Gain</p>
              <p className="stat-value">
                {collectiveHours > 0
                  ? `${((analysis.recommendation.timeSavedHours / collectiveHours) * 100).toFixed(0)}%`
                  : '0%'}
              </p>
              <p className="stat-context">If recommendation is followed</p>
            </article>
          </div>

          <CollapsibleSection
            id="template-panel"
            title="Ready-to-use template"
            open={templateOpen}
            onToggle={() => setTemplateOpen((value) => !value)}
          >
            <div className="space-y-4">
              <pre className="template-code">
                <code>{templateText}</code>
              </pre>
              <Button
                type="button"
                variant="secondary"
                leftIcon={<Copy className="h-4 w-4" aria-hidden="true" />}
                onClick={handleCopyTemplate}
              >
                {copyState === 'idle'
                  ? 'Copy'
                  : copyState === 'copied'
                    ? 'Copied!'
                    : 'Copy failed'}
              </Button>
            </div>
          </CollapsibleSection>

          <CollapsibleSection
            id="why-panel"
            title="Why this score?"
            open={whyOpen}
            onToggle={() => setWhyOpen((value) => !value)}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Strengths identified
              </p>
              <ul className="why-list mt-2">
                {strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <p className="mt-4 text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Concerns identified
              </p>
              <ul className="why-list mt-2">
                {concerns.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              {analysis.redFlags.length > 0 ? (
                <div className="alert-box">
                  <p className="mb-2 text-sm font-semibold">Red flags</p>
                  <ul className="why-list" style={{ color: 'inherit' }}>
                    {analysis.redFlags.map((flag) => (
                      <li key={flag}>{flag}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </CollapsibleSection>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              variant="primary"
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
              {shareState === 'idle'
                ? 'Share Results'
                : shareState === 'copied'
                  ? 'Link Copied'
                  : 'Shared'}
            </Button>
            <Button
              type="button"
              variant="tertiary"
              leftIcon={<FileDown className="h-4 w-4" aria-hidden="true" />}
              onClick={handleExportPdf}
            >
              Download as PDF
            </Button>
          </div>
        </div>
      </motion.main>

      {pdfMessage ? <div className="toast">{pdfMessage}</div> : null}
    </>
  )
}
