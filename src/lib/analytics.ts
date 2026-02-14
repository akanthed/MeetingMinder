type UmamiPayload = Record<string, string | number | boolean | null>

declare global {
  interface Window {
    umami?: {
      track: (eventName: string, payload?: UmamiPayload) => void
    }
  }
}

export function trackEvent(eventName: string, payload?: UmamiPayload): void {
  if (typeof window === 'undefined') {
    return
  }

  if (!window.umami?.track) {
    return
  }

  window.umami.track(eventName, payload)
}

