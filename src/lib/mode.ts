export const IS_STATIC = import.meta.env.VITE_STATIC_MODE === 'true'
export const PUBLIC_GITHUB_REPO = import.meta.env.VITE_PUBLIC_REPO || 'kiritoko1029/mitnc-radar'
export const WORKFLOW_FILE = 'mitnc-hourly.yml'
export const GITHUB_WORKFLOW_URL = `https://github.com/${PUBLIC_GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}`
export const STATIC_DATA_BASE = (import.meta.env.VITE_DATA_BASE_URL || './data').replace(/\/$/, '')

export function nextCloudRunIso(): string {
  const d = new Date()
  d.setUTCSeconds(0, 0)
  if (d.getUTCMinutes() >= 7) d.setUTCHours(d.getUTCHours() + 1)
  d.setUTCMinutes(7)
  return d.toISOString()
}
