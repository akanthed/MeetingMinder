import type {
  MeetingAnalysis,
  MeetingFormValues,
  Recommendation,
  ScoreFactor,
  Verdict,
} from '../types'

const EASTER_EGG_PHRASE = 'definitely not an email'
const HOURLY_RATE = 100
const ASYNC_READINESS_DELTA: Record<MeetingFormValues['asyncOption'], number> = {
  slack: -1,
  email: -2,
  video: -3,
  doc: -4,
}

const TEMPLATES = {
  low: `Hi team, quick update on [topic]:

✅ What's done: [placeholder]
🚧 In progress: [placeholder]
🔜 Next steps: [placeholder]

Questions? Reply here or DM me.`,
  medium: `Hey team, I recorded a quick update on [topic]: [link]

TL;DR:
- [Key point 1]
- [Key point 2]
- [Key point 3]

👍 if aligned, or comment with questions.`,
  high: `Great - this meeting makes sense!

To make it even better:
✅ Share agenda 24hrs ahead
✅ Time-box each topic
✅ End with clear next steps
✅ Record for absent folks`,
}

export function createMeetingAnalysis(
  values: MeetingFormValues,
  id: string = crypto.randomUUID(),
): MeetingAnalysis {
  const normalizedTopic = values.topic.trim().toLowerCase()
  const factors: ScoreFactor[] = []
  const redFlags: string[] = []

  const addFactor = (label: string, delta: number) => {
    factors.push({
      label,
      delta,
      type: delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral',
    })
  }

  if (normalizedTopic === EASTER_EGG_PHRASE) {
    addFactor('Easter egg unlocked: this definitely should be a meeting.', 50)
  } else {
    const isStatusUpdate = normalizedTopic.includes('status update')

    if (isStatusUpdate) {
      addFactor('The topic looks like a status update that usually works async.', -30)
    }

    if (!isStatusUpdate) {
      const topicSignal = getTopicSignal(values.topic)
      if (topicSignal) {
        addFactor(topicSignal.label, topicSignal.delta)
      }
    }

    if (values.goal === 'share_update') {
      addFactor('The goal is sharing updates, which is usually asynchronous.', -25)
    }

    if (values.goal === 'make_decision') {
      addFactor('Decision making benefits from live alignment and tradeoff discussion.', 25)
    }

    if (values.goal === 'brainstorm') {
      addFactor('Brainstorming can benefit from live energy and quick iteration.', 20)
    }

    if (values.goal === 'solve_problem') {
      addFactor('Live collaboration helps unblock complex problems quickly.', 20)
    }

    if (values.attendees > 5) {
      addFactor('More than 5 attendees increases coordination cost.', -10)
    }

    if (values.attendees > 8) {
      addFactor('More than 8 attendees heavily amplifies context-switching and idle time.', -20)
    }

    if (values.attendees <= 3) {
      addFactor('A small group can usually move faster and decide clearly.', 15)
    }

    if (values.duration > 60) {
      addFactor('Long meetings usually lose focus after the first hour.', -15)
    }

    if (values.duration <= 30) {
      addFactor('A short, time-boxed session can stay focused.', 10)
    }

    if (!values.docsShared) {
      addFactor('No pre-read materials means time is spent syncing basic context.', -20)
    }

    if (values.docsShared) {
      addFactor('Pre-shared docs reduce meeting prep and context overhead.', 10)
    }

    if (values.canWait) {
      addFactor('If this can wait, synchronous time is likely not urgent.', -15)
    }

    addFactor(getAsyncReadinessLabel(values.asyncOption), ASYNC_READINESS_DELTA[values.asyncOption])
  }

  const rawScore = 50 + factors.reduce((sum, item) => sum + item.delta, 0)
  const score = normalizeScore(rawScore, normalizedTopic === EASTER_EGG_PHRASE)

  const verdict = getVerdict(score)
  const verdictLabel = getVerdictLabel(verdict)
  const template = getTemplate(score)
  const recommendation = getRecommendation(score, values)

  const importantFactors = [...factors].sort(
    (a, b) => Math.abs(b.delta) - Math.abs(a.delta),
  )

  importantFactors
    .filter((item) => item.delta < 0 && Math.abs(item.delta) >= 15)
    .slice(0, 3)
    .forEach((item) => redFlags.push(item.label))

  while (importantFactors.length < 3) {
    importantFactors.push({
      label: 'Your inputs were balanced, so this score sits in the middle.',
      delta: 0,
      type: 'neutral',
    })
  }

  return {
    id,
    createdAt: new Date().toISOString(),
    score,
    verdict,
    verdictLabel,
    values,
    factors: importantFactors.slice(0, 5),
    redFlags,
    recommendation,
    template,
    easterEgg: normalizedTopic === EASTER_EGG_PHRASE,
  }
}

function normalizeScore(rawScore: number, isEasterEgg: boolean): number {
  if (isEasterEgg) {
    return 100
  }

  if (rawScore > 95) {
    const compressedHigh = 95 + (rawScore - 95) * 0.45
    return roundScore(clampScore(compressedHigh))
  }

  if (rawScore < 5) {
    const compressedLow = 5 - (5 - rawScore) * 0.45
    return roundScore(clampScore(compressedLow))
  }

  return roundScore(clampScore(rawScore))
}

function getTopicSignal(topic: string): { label: string; delta: number } | null {
  const normalized = topic.trim().toLowerCase()

  if (!normalized) {
    return null
  }

  if (/\bdecision\b|\bapprove\b|\bgo\/no-go\b/.test(normalized)) {
    return {
      label: 'Topic signals a decision point where live discussion can reduce ambiguity.',
      delta: 8,
    }
  }

  if (/\bstrategy\b|\bplanning\b|\broadmap\b/.test(normalized)) {
    return {
      label: 'Strategic planning usually benefits from synchronized alignment.',
      delta: 6,
    }
  }

  if (/\bproblem\b|\bincident\b|\boutage\b|\bblocker\b/.test(normalized)) {
    return {
      label: 'Problem-solving topics often move faster with real-time collaboration.',
      delta: 7,
    }
  }

  if (/\bbrainstorm\b|\bideation\b/.test(normalized)) {
    return {
      label: 'Ideation sessions can gain momentum from quick live feedback loops.',
      delta: 5,
    }
  }

  return null
}

function getAsyncReadinessLabel(asyncOption: MeetingFormValues['asyncOption']): string {
  if (asyncOption === 'slack') {
    return 'A Slack fallback exists, lowering urgency for a live call slightly.'
  }

  if (asyncOption === 'email') {
    return 'An email brief can replace part of the meeting context sync.'
  }

  if (asyncOption === 'video') {
    return 'An async video walkthrough can remove much of the live update overhead.'
  }

  return 'A shared doc workflow can often eliminate the need for status-heavy meetings.'
}

export function getVerdict(score: number): Verdict {
  if (score <= 30) {
    return 'dont_meet'
  }

  if (score <= 60) {
    return 'reconsider'
  }

  return 'meet'
}

export function getVerdictLabel(verdict: Verdict): string {
  if (verdict === 'dont_meet') {
    return "❌ Don't Meet"
  }

  if (verdict === 'reconsider') {
    return '⚠️ Maybe Reconsider'
  }

  return '✅ Meeting Makes Sense'
}

export function getVerdictStyle(score: number): {
  gradient: string
  textColor: string
} {
  if (score <= 30) {
    return {
      gradient: 'from-[#FEE2E2] to-[#FECACA]',
      textColor: 'text-red-700',
    }
  }

  if (score <= 60) {
    return {
      gradient: 'from-[#FEF3C7] to-[#FCD34D]',
      textColor: 'text-amber-800',
    }
  }

  return {
    gradient: 'from-[#D1FAE5] to-[#A7F3D0]',
    textColor: 'text-emerald-800',
  }
}

export function getTemplate(score: number): string {
  if (score <= 30) {
    return TEMPLATES.low
  }

  if (score <= 60) {
    return TEMPLATES.medium
  }

  return TEMPLATES.high
}

function getRecommendation(score: number, values: MeetingFormValues): Recommendation {
  const collectiveHours = (values.attendees * values.duration) / 60

  if (score <= 30) {
    return {
      title: 'Send a Slack message instead',
      detail: 'Summarize decisions async and collect questions in a thread.',
      method: 'slack',
      timeSavedHours: collectiveHours,
      costSaved: roundToNearest(collectiveHours * HOURLY_RATE, 10),
    }
  }

  if (score <= 60) {
    const mediumTime = collectiveHours * 0.6
    return {
      title: 'Share an async brief before meeting live',
      detail: 'Use a short video or concise document to reduce meeting time.',
      method: values.asyncOption,
      timeSavedHours: mediumTime,
      costSaved: roundToNearest(mediumTime * HOURLY_RATE, 10),
    }
  }

  return {
    title: 'Meeting is justified, optimize the execution',
    detail: 'Keep agenda tight, assign owners, and document clear outcomes.',
    method: 'meeting',
    timeSavedHours: Math.max(0.5, collectiveHours * 0.2),
    costSaved: null,
  }
}

function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value))
}

function roundScore(value: number): number {
  return Number(value.toFixed(1))
}
