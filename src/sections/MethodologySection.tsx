import { ArrowUpRight, Code2, Database, Scale, ShieldAlert } from 'lucide-react'
import type { MonitorStatus } from '@/types/monitor'
import { IS_STATIC } from '@/lib/mode'

export function MethodologySection({ status }: { status: MonitorStatus }) {
  return (
    <section id="methodology" className="scroll-mt-24">
      <div className="mb-5">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">统计口径、边界与运行方式</h2>
        <p className="mt-1 text-sm muted-text">为什么这个数字比“README 提及量”更可靠，以及它仍然遗漏什么。</p>
      </div>

      <div className="rounded-2xl border border-[oklch(0.84_0.05_35)] bg-[var(--signal-soft)]/65 p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <Scale className="mt-0.5 h-5 w-5 shrink-0 text-[var(--signal)]" />
          <div className="text-sm leading-relaxed text-[var(--ink)]">
            <p className="font-semibold">MITNC-1.0 官方自我定位为 source-available（源码可用），不是 OSI 定义下的开源许可证。</p>
            <p className="mt-1 text-xs leading-relaxed muted-text sm:text-sm sm:text-[var(--ink)]">
              它给予 Anthropic 以外的用户 MIT 式权限，但点名排除 Anthropic, PBC 及其关联方、爬虫与训练流水线，触及《开源定义》第 5 条（不得歧视特定个人或群体）。本站监测的是“采用该许可证文本的仓库”，不代表对其开源性或法律效力的背书。
              <a href="https://github.com/the-shop/mitnc" target="_blank" rel="noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 font-medium text-[var(--signal)] hover:underline">
                官方说明 <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </p>
          </div>
        </div>
      </div>

      <div className="panel mt-4 grid divide-y divide-[var(--line)] md:grid-cols-3 md:divide-x md:divide-y-0">
        <div className="p-6">
          <div className="flex items-center gap-2 text-base font-semibold">
            <Code2 className="h-4.5 w-4.5 text-[var(--mint)]" />
            主指标如何核验
          </div>
          <ol className="mt-4 space-y-3 text-xs leading-relaxed muted-text">
            <li><strong className="text-[var(--ink)]">汇集候选：</strong>用官方 Search API 检索 README 中的 <code className="font-mono-code">LicenseRef-MITNC-1.0</code>、<code className="font-mono-code">topic:mitnc</code>、名称/简介关键词；认证时追加代码检索，默认排除 fork。</li>
            <li><strong className="text-[var(--ink)]">原文核验：</strong>从 raw.githubusercontent.com 读取仓库根目录 <code className="font-mono-code">LICENSE</code>、<code className="font-mono-code">LICENSE.md</code>、<code className="font-mono-code">LICENSE.txt</code>。</li>
            <li><strong className="text-[var(--ink)]">三重特征匹配：</strong>同时包含 <code className="font-mono-code">LicenseRef-MITNC-1.0</code>、MITNC 标题或 NO CLAUDE 条款以及 Anthropic 排除对象，才计入已核验。</li>
            <li><strong className="text-[var(--ink)]">撤换复检：</strong>每轮优先重读所有已知采用仓库；明确读到非 MITNC 或文件消失即扣减并记入撤换日志，网络超时则保留上次结果并标记。</li>
          </ol>
          <p className="mt-4 rounded-lg bg-[var(--mint-soft)] p-3 text-xs leading-relaxed text-[var(--ink)]">
            因此主指标是<strong>可公开复核的已核验采用数（下限）</strong>：只把 LICENSE 放在非标准文件名（如 <code className="font-mono-code">LICENSE-MITNC</code>）或 GitHub 尚未索引的极新仓库可能未纳入。
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2 text-base font-semibold">
            <ShieldAlert className="h-4.5 w-4.5 text-[var(--signal)]" />
            为什么不用 license: 筛选
          </div>
          <p className="mt-4 text-xs leading-relaxed muted-text">
            GitHub 的 <code className="font-mono-code">license:</code> 限定符依赖平台自带许可证识别器。MITNC 官方仓库及采用者目前被识别为 <code className="font-mono-code">key: &quot;other&quot;</code>、<code className="font-mono-code">spdx_id: NOASSERTION</code>，所以 <code className="font-mono-code">license:mitnc</code> 直接报 Validation Failed。
          </p>
          <p className="mt-3 text-xs leading-relaxed muted-text">
            官方指定的 SPDX 自定义引用为 <code className="font-mono-code">LicenseRef-MITNC-1.0</code>；裸写 <code className="font-mono-code">MITNC-1.0</code> 不是合法 SPDX 表达式。官方也建议 npm 的 <code className="font-mono-code">package.json</code> 使用 <code className="font-mono-code">SEE LICENSE IN LICENSE</code>，这正是很多包元数据看不出 MITNC 的原因。
          </p>
          <div className="mt-4 space-y-2 rounded-xl bg-[var(--surface-soft)] p-3 text-xs">
            <div className="text-[11px] font-medium muted-text">当前实际查询语句</div>
            <div className="font-mono-code break-all text-[11px] text-[var(--ink)]">{status.queries.readme}</div>
            <div className="font-mono-code break-all text-[11px] text-[var(--ink)]">{status.queries.codeSpdx}</div>
            <div className="font-mono-code break-all text-[11px] text-[var(--ink)]">{status.queries.topic}</div>
          </div>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2 text-base font-semibold">
            <Database className="h-4.5 w-4.5 text-[var(--mint)]" />
            每小时任务与本地持久化
          </div>
          <ul className="mt-4 space-y-3 text-xs leading-relaxed muted-text">
            <li><strong className="text-[var(--ink)]">触发机制：</strong>{IS_STATIC ? 'GitHub Actions 定时工作流在每小时第 7 分钟触发，使用 concurrency 锁避免并发叠加，完成后自动部署到 Cloudflare Pages。' : '本地 Node 服务内置定时器在每个整点 :00 触发。若上一轮仍在运行则顺延，绝不并发叠加。'}</li>
            <li><strong className="text-[var(--ink)]">服务生命周期：</strong>{IS_STATIC ? '完全在云端运行，不依赖任何人的电脑开机；GitHub 公共仓库每小时任务偶有排队延迟。手动触发可在 GitHub Actions 页面点击 Run workflow。' : '需要本地预览/生产服务处于运行状态。页面关掉不影响扫描；若整个服务停止或电脑休眠，重新启动后若最近快照已超过 65 分钟会立即补扫。'}</li>
            <li><strong className="text-[var(--ink)]">持久化位置：</strong>{IS_STATIC ? '扫描状态保存在 GitHub 仓库的 data/state.json，每小时自动提交；网页和 JSON 快照通过 Cloudflare Pages 全球分发，所有访客看到同一份数据。' : 'app/data/state.json 原子写入，保存候选池、已知许可文件路径、真实历史快照与撤换记录。跨浏览器共享同一份数据。'}</li>
            <li><strong className="text-[var(--ink)]">限额保护：</strong>搜索请求自动节流并读取 X-RateLimit 响应头；遇到 403/429 不密集重试，保留已有候选继续原文核验并在页面给出提示。</li>
          </ul>
        </div>
      </div>
    </section>
  )
}
