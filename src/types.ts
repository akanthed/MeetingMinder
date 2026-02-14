export type MeetingGoal =
  | ''
  | 'share_update'
  | 'make_decision'
  | 'brainstorm'
  | 'solve_problem'
  | 'build_alignment'
  | 'other'

export type AsyncOption = 'slack' | 'email' | 'video' | 'doc'

export type Verdict = 'dont_meet' | 'reconsider' | 'meet'

export type FactorType = 'positive' | 'negative' | 'neutral'

export interface ScoreFactor {
  label: string
  delta: number
  type: FactorType
}

export interface Recommendation {
  title: string
  detail: string
  method: AsyncOption | 'meeting'
  timeSavedHours: number
  costSaved: number | null
}

export interface MeetingFormValues {
  topic: string
  goal: MeetingGoal
  attendees: number
  duration: number
  asyncOption: AsyncOption
  canWait: boolean
  docsShared: boolean
}

export interface MeetingAnalysis {
  id: string
  createdAt: string
  score: number
  verdict: Verdict
  verdictLabel: string
  values: MeetingFormValues
  factors: ScoreFactor[]
  redFlags: string[]
  recommendation: Recommendation
  template: string
  easterEgg: boolean
}

export const DEFAULT_FORM_VALUES: MeetingFormValues = {
  topic: '',
  goal: '',
  attendees: 5,
  duration: 30,
  asyncOption: 'slack',
  canWait: false,
  docsShared: false,
}
