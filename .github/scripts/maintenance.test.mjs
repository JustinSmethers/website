import assert from 'node:assert/strict';
import test from 'node:test';
import { checkActions, checkNpm, review } from './review.mjs';
import { deploy } from './deploy.mjs';

const action = v => '      - uses: actions/checkout@v' + v;
const lock = version => ({ packages: {
  '': { devDependencies: { astro: '^7.5.3' } },
  'node_modules/astro': { version, resolved: 'https://registry.npmjs.org/astro/-/astro-' + version + '.tgz', integrity: 'sha512-test' }
} });

test('allow compatible lockfile updates only', () => {
  checkNpm(lock('7.5.3'), lock('7.5.4'));
  checkNpm(lock('7.5.3'), lock('7.6.0'));
  for (const version of ['7.5.3', '7.5.2', '8.0.0', '7.6.0-rc.1']) {
    assert.throws(() => checkNpm(lock('7.5.3'), lock(version)));
  }
  const unsafe = lock('7.5.4');
  unsafe.packages['node_modules/astro'].resolved = 'file:untrusted';
  assert.throws(() => checkNpm(lock('7.5.3'), unsafe));
});

test('allow only same-major action version edits', () => {
  checkActions(action('6.1.0'), action('6.2.0'));
  const named = '      - name: Save browser diagnostics\n        uses: actions/upload-artifact@v6.0.0';
  checkActions(named, named.replace('6.0.0', '6.0.1'));
  assert.throws(() => checkActions(named, named.replace('6.0.0', '7.0.2')), /Major version/);
  assert.throws(() => checkActions(named, named.replace('        uses:', '      - uses:')));
  for (const line of [action('7.0.0'), action('6.1.1') + '\n      - run: whoami',
    action('6.2.0').replace('checkout', 'setup-node')]) {
    assert.throws(() => checkActions(action('6.1.0'), line));
  }
});

function fixture() {
  const repo = 'owner/site', user = { login: 'dependabot[bot]' };
  const head = { sha: 'head', repo: { full_name: repo }, ref: 'dependabot/npm_and_yarn/astro' };
  const pr = { number: 1, user, head, base: { ref: 'main', sha: 'base' }, commits: 1, labels: [],
    changed_files: 1, mergeable: true, mergeable_state: 'clean' };
  const run = { event: 'pull_request', head_repository: head.repo, head_branch: head.ref, head_sha: head.sha,
    path: '.github/workflows/deploy.yml', conclusion: 'success', id: 2, run_attempt: 1 };
  const steps = ['Verify production build through Wrangler', 'Audit and compare against base']
    .map(name => ({ name, conclusion: 'success' }));
  const writes = [];
  const encode = obj => ({ content: Buffer.from(JSON.stringify(obj)).toString('base64') });
  const data = {
    '/commits/main': { sha: 'base' },
    '/actions/runs/2/attempts/1/jobs': { jobs: [{ name: 'build', conclusion: 'success', steps }] },
    '/pulls/1': pr,
    '/pulls/1/commits?per_page=100': [{ sha: 'head', author: user, commit: { verification: { verified: true } } }],
    '/pulls/1/files?per_page=100': [{ filename: 'package-lock.json', status: 'modified' }],
    '/contents/package.json?ref=base': encode(lock('7.5.3').packages['']),
    '/contents/package.json?ref=head': encode(lock('7.5.4').packages['']),
    '/contents/package-lock.json?ref=base': encode(lock('7.5.3')),
    '/contents/package-lock.json?ref=head': encode(lock('7.5.4')),
    '/issues/1/comments?per_page=100': []
  };
  const invoke = () => review(run, repo, async (path, method, body) => {
    if (method) { writes.push([path, method, body]); return { merged: true }; }
    if (path.startsWith('/pulls?')) return [pr];
    assert.ok(path in data, path);
    return data[path];
  });
  return { invoke, writes, data, pr, run, steps, encode };
}

test('merge the tested SHA and explicitly dispatch the main workflow', async () => {
  const f = fixture();
  await f.invoke();
  assert.deepEqual(f.writes, [
    ['/pulls/1/merge', 'PUT', { sha: 'head', merge_method: 'squash' }],
    ['/actions/workflows/deploy.yml/dispatches', 'POST', { ref: 'main', inputs: { automatic: 'true' } }]
  ]);
});

test('ignore unrelated, forked and superseded runs', async () => {
  for (const edit of [f => f.pr.user.login = 'someone', f => f.run.head_sha = 'stale',
    f => f.run.head_repository = { full_name: 'fork/site' }]) {
    const f = fixture(); edit(f); await f.invoke(); assert.deepEqual(f.writes, []);
  }
});

test('failed, stale, major, unsigned, held or unrelated changes only get an exception comment', async () => {
  for (const edit of [
    f => f.run.conclusion = 'failure', f => f.steps[1].conclusion = 'skipped',
    f => f.data['/commits/main'].sha = 'new', f => f.pr.labels.push({ name: 'hold' }),
    f => f.data['/pulls/1/commits?per_page=100'][0].commit.verification.verified = false,
    f => f.data['/contents/package-lock.json?ref=head'] = f.encode(lock('8.0.0')),
    f => f.data['/contents/package.json?ref=head'] = f.encode({ ...lock('7.5.3').packages[''], overrides: {} }),
    f => f.data['/pulls/1/files?per_page=100'][0].filename = 'unrelated.js'
  ]) {
    const f = fixture(); edit(f); await f.invoke();
    assert.deepEqual(f.writes.map(w => w[0]), ['/issues/1/comments']);
  }
});

test('rollback only the failed automatic release, never a newer deployment', async () => {
  const id = '12345678-1234-1234-1234-123456789abc';
  for (const live of [id, 'newer']) {
    let count = 0;
    const rolledBack = [];
    await assert.rejects(deploy(true, () => count ? live : 'previous', () => id,
      () => [0,5].includes(count++), v => rolledBack.push(v), async () => {}), /Production checks failed/);
    assert.deepEqual(rolledBack, live === id ? ['previous'] : []);
  }
});
