import { MonitorService } from '../server/monitor.mjs';

const service = new MonitorService();
await service.resolveAuthProfile(true);
console.log('Auth:', service.authProfile.authenticated ? `${service.authProfile.login} (${service.authProfile.source})` : 'anonymous');
const arg = process.argv[2] || 'initial';
const trigger = arg === 'manual' ? 'manual' : arg === 'hourly' || arg === 'scheduled' ? 'scheduled' : 'initial';
const started = await service.startScan(trigger);
if (!started.started) {
  console.error('Could not start:', started);
  process.exit(1);
}

const timer = setInterval(() => {
  const r = service.run;
  console.log(`[${r.phase}] checked=${r.checked}/${r.toCheck} found=${r.verifiedFound} liveVerified=${Array.from(service.candidates.values()).filter((c) => c.verified).length} candidates=${service.candidates.size}`);
}, 10_000);

while (service.run.running) {
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
clearInterval(timer);
await service.persist();
console.log('Final run:', JSON.stringify(service.run, null, 2));
console.log('Latest snapshot:', JSON.stringify(service.snapshots.at(-1), null, 2));
service.dispose();
