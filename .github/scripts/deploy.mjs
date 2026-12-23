import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
function wrangler(...args) {
  return execFileSync('node_modules/.bin/wrangler', args, {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, NO_COLOR: '1' }
  });
}

function activeVersion() {
  const { versions } = JSON.parse(wrangler('deployments', 'status', '--json'));
  if (versions.length !== 1 || versions[0].percentage !== 100 || !uuid.test(versions[0].version_id))
    throw Error('Expected one active Worker version');
  return versions[0].version_id;
}

async function healthy() {
  const probes = ['justinsmethers.com', 'www.justinsmethers.com'].flatMap(host =>
    ['/', '/about/', '/sitemap.xml'].map(async path => {
      const url = 'https://' + host + path;
      const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
      const body = await res.text();
      const ok = res.status === 200 && body.includes(path.endsWith('.xml') ? '<urlset' : 'Justin Smethers');
      if (!ok) console.error('Failed production check', url, res.status);
      return ok;
    }));
  return (await Promise.all(probes)).every(Boolean);
}

export async function deploy(automatic, active, publish, check, rollback, sleep = wait) {
  const previous = automatic ? active() : null;
  if (automatic && !await check()) throw Error('Site already unhealthy. Deployment stopped.');
  const current = publish();
  for (let i = 0; i < 4; i++) {
    await sleep(10000);
    try {
      if (await check()) return console.log('Production checks passed on both domains');
    } catch (error) {
      if (i === 3) throw error; // A network error alone cannot justify rollback.
    }
  }
  if (automatic && uuid.test(current) && previous !== current && active() === current) {
    rollback(previous);
    await sleep(10000);
    if (!await check()) throw Error('Site still unhealthy after rollback');
    throw Error('Production checks failed. Previous healthy Worker restored.');
  }
  throw Error('Production checks failed. Check the active deployment.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await deploy(process.env.AUTOMATIC === 'true', activeVersion, () => {
    const output = wrangler('deploy');
    console.log(output);
    return output.match(/Current Version ID:\s*([\da-f-]+)/i)?.[1];
  }, healthy, version => console.log(wrangler('rollback', version, '--yes', '--message',
    'Automatic dependency deployment failed production checks')));
}
