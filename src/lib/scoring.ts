import type {
  MeetingAnalysis,
  MeetingFormValues,
  Recommendation,
  ScoreFactor,
  Verdict,
} from '../types'

const EASTER_EGG_PHRASE = 'definitely not an email'
const HOURLY_RATE = 100

const STATUS_PATTERN = /(status|sync|fyi|heads\s*up)/i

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
    addFactor('Easter egg phrase detected. Forced optimal score.', 50)
  } else {
    if (STATUS_PATTERN.test(values.topic)) {
      addFactor('Topic appears to be a status/sync update.', -30)
    }

    if (values.attendees > 8) {
      addFactor('More than 8 attendees significantly increases coordination cost.', -20)
    } else if (values.attendees > 5) {
      addFactor('More than 5 attendees increases coordination cost.', -10)
    } else if (values.attendees <= 3) {
      addFactor('3 or fewer attendees supports focused decision-making.', 15)
    }

    if (values.duration > 60) {
      addFactor('Duration exceeds 1 hour.', -15)
    } else if (values.duration <= 30) {
      addFactor('Duration is 30 minutes or less.', 10)
    }

    switch (values.goal) {
      case 'share_update':
        addFactor('Primary goal is sharing updates (better async).', -25)
        break
      case 'make_decision':
        addFactor('Primary goal is decision-making.', 25)
        break
      case 'brainstorm':
        addFactor('Primary goal is brainstorming.', 20)
        break
      case 'solve_problem':
        addFactor('Primary goal is problem-solving.', 20)
        break
      case 'build_alignment':
        addFactor('Primary goal is alignment. Neutral score impact.', 0)
        break
      case 'other':
        addFactor('Primary goal is custom/other. Neutral score impact.', 0)
        break
      default:
        break
    }

    if (values.docsShared) {
      addFactor('Pre-meeting docs are shared.', 10)
    } else {
      addFactor('No pre-meeting docs shared.', -20)
    }

    if (values.canWait) {
      addFactor('Meeting can wait until later.', -15)
    }
  }

  const rawScore = normalizedTopic === EASTER_EGG_PHRASE
    ? 100
    : 50 + factors.reduce((sum, factor) => sum + factor.delta, 0)

  const score = clampAndRound(rawScore)
  const verdict = getVerdict(score)
  const verdictLabel = getVerdictLabel(verdict)
  const template = getTemplate(score)
  const recommendation = getRecommendation(score, values)

  const rankedFactors = [...factors]
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 5)

  rankedFactors
    .filter((factor) => factor.delta <= -15)
    .slice(0, 3)
    .forEach((factor) => redFlags.push(factor.label))

  if (rankedFactors.length < 3) {
    rankedFactors.push({
      label: 'Inputs are balanced; score remains near the baseline.',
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
    factors: rankedFactors,
    redFlags,
    recommendation,
    template,
    easterEgg: normalizedTopic === EASTER_EGG_PHRASE,
  }
}

function clampAndRound(score: number): number {
  return Number(Math.max(0, Math.min(100, score)).toFixed(1))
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
    return '❌ Don\'t Meet'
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
      textColor: 'text-[#B91C1C]',
    }
  }

  if (score <= 60) {
    return {
      gradient: 'from-[#FFF7ED] to-[#FED7AA]',
      textColor: 'text-[#9A3412]',
    }
  }

  return {
    gradient: 'from-[#D1FAE5] to-[#A7F3D0]',
    textColor: 'text-[#166534]',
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
      detail: 'Asynchronous status communication is likely to deliver the same outcome faster.',
      method: 'slack',
      timeSavedHours: collectiveHours,
      costSaved: roundToNearest(collectiveHours * HOURLY_RATE, 10),
    }
  }

  if (score <= 60) {
    const timeSaved = collectiveHours * 0.55
    return {
      title: 'Share an async video or written brief first',
      detail: 'Collect feedback asynchronously, then meet only if unresolved decisions remain.',
      method: values.docsShared ? 'doc' : 'video',
      timeSavedHours: timeSaved,
      costSaved: roundToNearest(timeSaved * HOURLY_RATE, 10),
    }
  }

  return {
    title: 'Proceed with the meeting and optimize execution',
    detail: 'Use a clear agenda, defined owners, and explicit next steps.',
    method: 'meeting',
    timeSavedHours: Math.max(0.5, collectiveHours * 0.2),
    costSaved: null,
  }
}

function roundToNearest(value: number, step: number): number {
  return Math.round(value / step) * step
}
