import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MonitorService } from '../server/monitor.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'data');
await fs.mkdir(OUT_DIR, { recursive: true });

const service = new MonitorService();
const status = service.getStatus();
status.run.running = false;
status.run.phase = status.snapshots.length ? 'done' : status.run.phase;

const repos = Array.from(service.candidates.values())
  .filter((c) => c.verified)
  .sort((a, b) => (b.stars || 0) - (a.stars || 0))
  .map((c) => service.publicCandidate(c));

const csvCell = (value) => {
  const s = value == null ? '' : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csvRows = repos.map((r) =>
  [
    r.fullName,
    r.stars ?? '',
    r.language || '',
    r.licensePath || '',
    r.htmlUrl,
    r.licenseUrl || '',
    r.pushedAt || '',
    r.lastVerifiedAt || '',
    r.copyright || '',
  ]
    .map(csvCell)
    .join(','),
);

await Promise.all([
  fs.writeFile(path.join(OUT_DIR, 'status.json'), JSON.stringify(status), 'utf8'),
  fs.writeFile(
    path.join(OUT_DIR, 'repos.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), count: repos.length, items: repos }),
    'utf8',
  ),
  fs.writeFile(
    path.join(OUT_DIR, 'export.csv'),
    '\uFEFFrepository,stars,language,license_file,repository_url,license_raw_url,pushed_at,last_verified_at,copyright\n' +
      csvRows.join('\n'),
    'utf8',
  ),
]);

service.dispose();
console.log(
  `Exported static data: ${repos.length} verified repos, ${status.snapshots.length} snapshots -> public/data/`,
);
