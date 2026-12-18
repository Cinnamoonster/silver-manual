type Timing = {
  duration: string
  conditional: boolean
  start: string
  end: string
  alerts: string
  reviewAlerts: boolean
}

// Cues are offsets from the chosen start. Preserve text when timing changes,
// but require the author to review all remaining offsets before saving.
export function editStep<T extends Timing>(step: T, patch: Partial<T>): T {
  const next = { ...step, ...patch }
  const changed =
    step.duration !== next.duration ||
    step.conditional !== next.conditional ||
    step.start !== next.start ||
    step.end !== next.end
  next.reviewAlerts = !!next.alerts.trim() && (next.reviewAlerts || changed)
  return next
}
