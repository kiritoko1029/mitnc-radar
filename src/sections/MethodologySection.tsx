import { ArrowUpRight, Code2, Database, Scale, ShieldAlert } from 'lucide-react'
import type { MonitorStatus } from '@/types/monitor'
import { useI18n } from '@/i18n/useI18n'
import { IS_STATIC } from '@/lib/mode'

export function MethodologySection({ status }: { status: MonitorStatus }) {
  const { lang } = useI18n()
  const zh = lang === 'zh'

  return (
    <section id="methodology" className="scroll-mt-24">
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{zh ? '统计口径、边界与运行方式' : 'Methodology & scope'}</h2>
        <p className="mt-1 text-sm muted-text">{zh ? '为什么这个数字比“README 提及量”更可靠，以及它仍然遗漏什么。' : 'Why verified counts differ from README mentions, and what they can still miss.'}</p>
      </div>

      <div className="rounded-2xl border border-[oklch(0.84_0.05_35)] bg-[var(--signal-soft)]/65 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <Scale className="mt-0.5 h-5 w-5 shrink-0 text-[var(--signal)]" />
          <div className="text-sm leading-relaxed text-[var(--ink)]">
            <p className="font-semibold">{zh ? 'MITNC-1.0 官方自我定位为 source-available（源码可用），不是 OSI 定义下的开源许可证。' : 'The authors of MITNC-1.0 describe it as source-available, not an OSI open source license.'}</p>
            <p className="mt-1 text-xs leading-relaxed muted-text sm:text-sm sm:text-[var(--ink)]">
              {zh
                ? '它给予 Anthropic 以外的用户 MIT 式权限，但点名排除 Anthropic, PBC 及其关联方、爬虫与训练流水线，触及《开源定义》第 5 条（不得歧视特定个人或群体）。本站监测的是“采用该许可证文本的仓库”，不代表对其开源性或法律效力的背书。'
                : 'It grants MIT-style permissions to everyone except Anthropic, PBC, its affiliates, crawlers, and training pipelines. That organization-specific exclusion conflicts with OSD §5 (non-discrimination). This dashboard neutrally tracks license adoption and makes no legal judgments.'}
              <a href="https://github.com/the-shop/mitnc" target="_blank" rel="noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 font-medium text-[var(--signal)] hover:underline">
                {zh ? '官方说明' : 'Official notes'} <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </p>
          </div>
        </div>
      </div>

      <div className="panel mt-4 grid divide-y divide-[var(--line)] md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-6">
          <div className="flex items-center gap-2 text-base font-semibold">
            <Code2 className="h-4.5 w-4.5 text-[var(--mint)]" />
            {zh ? '主指标如何核验' : 'How the main count is verified'}
          </div>
          <ol className="mt-4 space-y-3 text-xs leading-relaxed muted-text">
            <li>
              <strong className="text-[var(--ink)]">{zh ? '汇集候选：' : 'Discovery: '}</strong>
              {zh
                ? <>用官方 Search API 检索 README 中的 <code className="font-mono-code">LicenseRef-MITNC-1.0</code>、<code className="font-mono-code">topic:mitnc</code>、名称/简介关键词；认证时追加代码检索，默认排除 fork。</>
                : <>Search for <code className="font-mono-code">LicenseRef-MITNC-1.0</code> in READMEs, <code className="font-mono-code">topic:mitnc</code>, and name/description keywords, plus code search when available (forks excluded).</>}
            </li>
            <li>
              <strong className="text-[var(--ink)]">{zh ? '原文核验：' : 'License check: '}</strong>
              {zh
                ? <>直接读取仓库根目录 <code className="font-mono-code">LICENSE</code>、<code className="font-mono-code">LICENSE.md</code>、<code className="font-mono-code">LICENSE.txt</code> 文本。</>
                : <>Read root <code className="font-mono-code">LICENSE</code>, <code className="font-mono-code">LICENSE.md</code>, or <code className="font-mono-code">LICENSE.txt</code> files directly.</>}
            </li>
            <li>
              <strong className="text-[var(--ink)]">{zh ? '三重特征匹配：' : 'Signature match: '}</strong>
              {zh
                ? <>同时包含 <code className="font-mono-code">LicenseRef-MITNC-1.0</code>、MITNC 标题或 NO CLAUDE 条款以及 Anthropic 排除对象，才计入已核验。</>
                : <>Require the SPDX identifier, MITNC title / NO CLAUDE clause, and the Anthropic exclusion.</>}
            </li>
            <li>
              <strong className="text-[var(--ink)]">{zh ? '撤换复检：' : 'Re-checking: '}</strong>
              {zh
                ? '每轮优先重读所有已知采用仓库；明确读到非 MITNC 或文件消失即扣减并记入变更名单，网络超时则保留上次结果。'
                : 'Known adopters are re-checked every round. Confirmed removals are deducted; network timeouts keep the previous status.'}
            </li>
          </ol>
          <p className="mt-4 rounded-lg bg-[var(--mint-soft)] p-3 text-xs leading-relaxed text-[var(--ink)]">
            {zh
              ? '因此主指标是可公开复核的已核验采用数（下限）：放在非标准文件名（如 LICENSE-MITNC）里的许可证或未及索引的极新仓库可能暂未纳入。'
              : 'The main figure is therefore a reproducible verified lower bound. Non-standard license filenames (e.g. LICENSE-MITNC) or brand-new unindexed repos may be omitted.'}
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2 text-base font-semibold">
            <ShieldAlert className="h-4.5 w-4.5 text-[var(--signal)]" />
            {zh ? '为什么不用 license: 筛选' : 'Why not license: search'}
          </div>
          <p className="mt-4 text-xs leading-relaxed muted-text">
            {zh
              ? 'GitHub 的 license: 限定符依赖平台自带许可证识别器。MITNC 官方仓库及采用者目前被识别为 key: "other"、spdx_id: NOASSERTION，所以 license:mitnc 直接报 Validation Failed。'
              : 'GitHub\'s license: qualifier relies on its built-in detector. MITNC currently returns key "other" and spdx_id NOASSERTION, so license:mitnc fails with Validation Failed.'}
          </p>
          <p className="mt-3 text-xs leading-relaxed muted-text">
            {zh
              ? '官方指定的 SPDX 自定义引用为 LicenseRef-MITNC-1.0；裸写 MITNC-1.0 不是合法 SPDX 表达式。官方也建议 npm 的 package.json 使用 SEE LICENSE IN LICENSE，这正是很多包元数据看不出 MITNC 的原因。'
              : 'The official custom SPDX reference is LicenseRef-MITNC-1.0; bare MITNC-1.0 is not a valid SPDX expression. npm packages often use SEE LICENSE IN LICENSE instead of an SPDX string.'}
          </p>
          <div className="mt-4 space-y-2 rounded-xl bg-[var(--surface-soft)] p-3 text-xs">
            <div className="text-[11px] font-medium muted-text">{zh ? '当前实际查询语句' : 'Actual search queries'}</div>
            <div className="font-mono-code break-all text-[11px] text-[var(--ink)]">{status.queries.readme}</div>
            <div className="font-mono-code break-all text-[11px] text-[var(--ink)]">{status.queries.codeSpdx}</div>
            <div className="font-mono-code break-all text-[11px] text-[var(--ink)]">{status.queries.topic}</div>
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2 text-base font-semibold">
            <Database className="h-4.5 w-4.5 text-[var(--mint)]" />
            {IS_STATIC ? (zh ? '数据更新与公开透明' : 'Updates & transparency') : (zh ? '每小时任务与本地持久化' : 'Hourly task & persistence')}
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed muted-text">
            <li>
              <strong className="text-[var(--ink)]">{IS_STATIC ? (zh ? '更新频率：' : 'Schedule: ') : (zh ? '触发机制：' : 'Trigger: ')}</strong>
              {IS_STATIC
                ? (zh ? '每小时自动从 GitHub 公开仓库读取并核验一次，更新后页面自动呈现最新结果，与访客设备无关。' : 'Public GitHub data is re-checked hourly and published automatically. Nothing depends on the visitor\'s device.')
                : (zh ? '本地服务内置定时器在每个整点 :00 触发；上一轮未结束时顺延，不并发叠加。' : 'Local timer runs at minute :00 and never overlaps an ongoing run.')}
            </li>
            <li>
              <strong className="text-[var(--ink)]">{IS_STATIC ? (zh ? '统计范围：' : 'Scope: ') : (zh ? '服务生命周期：' : 'Lifecycle: ')}</strong>
              {IS_STATIC
                ? (zh ? '公开且非 fork 的仓库；若已收录仓库撤换许可证，下一轮会如实扣减，并在「每小时变更」中列出名单。' : 'Public non-fork repos. Confirmed removals are deducted on the next round and listed under Hourly changes.')
                : (zh ? '需要本地服务保持运行；服务重启后若最近快照超过 65 分钟会立即补扫。' : 'Requires the local service to run; a catch-up scan starts if the latest snapshot is over 65 minutes old.')}
            </li>
            <li>
              <strong className="text-[var(--ink)]">{IS_STATIC ? (zh ? '公开可复核：' : 'Verifiable: ') : (zh ? '持久化位置：' : 'Storage: ')}</strong>
              {IS_STATIC
                ? (zh ? '每次完成的核验都会保留为真实历史快照，收录仓库均附 GitHub 与 LICENSE 原文链接供任何人核对。' : 'Every completed check is kept as a real snapshot, with direct links to each GitHub repository and LICENSE file.')
                : (zh ? 'app/data/state.json 原子写入，保存候选池、历史快照与撤换记录。' : 'State, snapshots, and removal records are atomically saved to app/data/state.json.')}
            </li>
            <li>
              <strong className="text-[var(--ink)]">{IS_STATIC ? (zh ? '核验质量：' : 'Data quality: ') : (zh ? '限额保护：' : 'Rate limits: ')}</strong>
              {IS_STATIC
                ? (zh ? '候选仓库会定期重新读取许可证文件，确保撤换许可的仓库能及时从当前计数中移除。' : 'Candidates are periodically re-fetched so removed licenses are promptly reflected in the total.')
                : (zh ? '请求自动节流；遇到限额时等待重置窗口，不密集重试。' : 'Requests are paced and respect rate-limit reset windows.')}
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
