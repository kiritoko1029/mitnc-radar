import { useCallback, useEffect, useRef, useState } from 'react'
import type { MonitorStatus } from '@/types/monitor'
import { IS_STATIC, PUBLIC_GITHUB_REPO, STATIC_DATA_BASE, WORKFLOW_FILE, nextCloudRunIso } from '@/lib/mode'
import { formatDateTime } from '@/lib/format'
import { useI18n } from '@/i18n/useI18n'

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `请求失败（HTTP ${res.status}）`)
  }
  return data as T
}

function normalizeCloudStatus(data: MonitorStatus): MonitorStatus {
  return {
    ...data,
    settings: { ...data.settings, scheduleEnabled: true },
    schedule: { ...data.schedule, nextRunAt: nextCloudRunIso(), intervalMinutes: 60 },
  }
}

export function useMonitor() {
  const { t } = useI18n()
  const [status, setStatus] = useState<MonitorStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'warn' } | null>(null)
  const noticeTimer = useRef<number | null>(null)

  const notify = useCallback((text: string, tone: 'ok' | 'warn' = 'ok') => {
    setNotice({ text, tone })
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 6500)
  }, [])

  const fetchStatus = useCallback(async (silent = false, bustCache = false) => {
    try {
      const url = IS_STATIC
        ? `${STATIC_DATA_BASE}/status.json${bustCache ? `?t=${Date.now()}` : ''}`
        : '/api/status'
      const res = await fetch(url, { cache: 'no-store' })
      const data = await parseJson<MonitorStatus>(res)
      setStatus(IS_STATIC ? normalizeCloudStatus(data) : data)
      setConnectionError(null)
    } catch (error) {
      setConnectionError(error instanceof Error ? error.message : '无法连接数据源')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchStatus()
    const interval = window.setInterval(
      () => {
        if (document.visibilityState === 'visible') void fetchStatus(true)
      },
      IS_STATIC ? 60_000 : status?.run.running ? 2000 : 12000,
    )
    const onVisible = () => {
      if (document.visibilityState === 'visible') void fetchStatus(true)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [fetchStatus, status?.run.running])

  const refreshNow = useCallback(async () => {
    if (IS_STATIC) {
      setBusyAction('refresh')
      try {
        await fetchStatus(true, true)
        let extra = ''
        try {
          const runsRes = await fetch(
            `https://api.github.com/repos/${PUBLIC_GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=1`,
            { headers: { Accept: 'application/vnd.github+json' } },
          )
          if (runsRes.ok) {
            const runs = (await runsRes.json()) as { workflow_runs?: Array<{ status: string; conclusion: string | null }> }
            const latest = runs.workflow_runs?.[0]
            if (latest && (latest.status === 'in_progress' || latest.status === 'queued')) {
              extra = ' GitHub 云端新一轮扫描正在进行中，完成后会自动更新本站。'
            }
          }
        } catch {
          // Status refresh already succeeded; Actions status check is best-effort.
        }
        notify(`已拉取最新云端快照${extra || `（快照完成于 ${formatDateTime(status?.summary.lastCompletedAt)}）`}`)
      } catch {
        notify('刷新云端快照失败，请稍后再试', 'warn')
      } finally {
        setBusyAction(null)
      }
      return
    }

    setBusyAction('refresh')
    try {
      const res = await fetch('/api/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok) {
        notify(t('新一轮 GitHub 扫描已启动，核验进度会实时更新。'))
      } else {
        notify(t(data.error || data.reason || '暂时无法启动扫描'), 'warn')
      }
      await fetchStatus(true)
    } catch (error) {
      notify(error instanceof Error ? error.message : t('启动扫描失败'), 'warn')
    } finally {
      setBusyAction(null)
    }
  }, [fetchStatus, notify, t, status?.summary.lastCompletedAt])

  const saveSettings = useCallback(
    async (payload: Record<string, unknown>) => {
      if (IS_STATIC) {
        notify('公网版由 GitHub Actions 定时托管，运行参数请在仓库中调整。', 'warn')
        return false
      }
      setBusyAction('settings')
      try {
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await parseJson<{ ok: boolean; message?: string; status: MonitorStatus }>(res)
        setStatus(data.status)
        notify(t(data.message || '设置已保存'))
        return true
      } catch (error) {
        notify(error instanceof Error ? error.message : t('保存失败'), 'warn')
        return false
      } finally {
        setBusyAction(null)
      }
    },
    [notify, t],
  )

  return {
    status,
    loading,
    connectionError,
    busyAction,
    notice,
    clearNotice: () => setNotice(null),
    fetchStatus,
    refreshNow,
    saveSettings,
    notify,
  }
}
