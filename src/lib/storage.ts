import type { MeetingAnalysis, MeetingFormValues } from '../types'

const DRAFT_KEY = 'meeting-minder-draft-v1'
const HISTORY_KEY = 'meeting-minder-history-v1'
const LAST_ROUTE_KEY = 'meeting-minder-last-route-v1'

function safeParse<T>(value: string | null): T | null {
  if (!value) {
    return null
  }

  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

function hasWindow(): boolean {
  return typeof window !== 'undefined'
}

export function loadDraftValues(): MeetingFormValues | null {
  if (!hasWindow()) {
    return null
  }

  return safeParse<MeetingFormValues>(window.localStorage.getItem(DRAFT_KEY))
}

export function saveDraftValues(values: MeetingFormValues): void {
  if (!hasWindow()) {
    return
  }

  window.localStorage.setItem(DRAFT_KEY, JSON.stringify(values))
}

export function clearDraftValues(): void {
  if (!hasWindow()) {
    return
  }

  window.localStorage.removeItem(DRAFT_KEY)
}

export function loadLastRoute(): string | null {
  if (!hasWindow()) {
    return null
  }

  return window.localStorage.getItem(LAST_ROUTE_KEY)
}

export function saveLastRoute(route: string): void {
  if (!hasWindow()) {
    return
  }

  window.localStorage.setItem(LAST_ROUTE_KEY, route)
}

export function getAnalysisHistory(): MeetingAnalysis[] {
  if (!hasWindow()) {
    return []
  }

  const history = safeParse<MeetingAnalysis[]>(window.localStorage.getItem(HISTORY_KEY))

  return Array.isArray(history) ? history : []
}

export function saveAnalysis(analysis: MeetingAnalysis): void {
  if (!hasWindow()) {
    return
  }

  const previous = getAnalysisHistory().filter((item) => item.id !== analysis.id)
  const next = [analysis, ...previous].slice(0, 5)

  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
}

export function findAnalysisById(id: string): MeetingAnalysis | null {
  const history = getAnalysisHistory()
  return history.find((entry) => entry.id === id) ?? null
}
