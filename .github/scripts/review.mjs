import { readFileSync } from 'node:fs';
import { isDeepStrictEqual as same } from 'node:util';
import { pathToFileURL } from 'node:url';

const bot = 'dependabot[bot]';
const workflow = '.github/workflows/deploy.yml';

function requireSafe(ok, message) {
  if (!ok) throw new Error(message);
}

function compatible(before, after) {
  const stable = /^(\d+)\.(\d+)\.(\d+)$/;
  requireSafe(stable.test(before) && stable.test(after), 'Unrecognized or prerelease version');
  const [a,b,c] = before.split('.').map(Number);
  const [x,y,z] = after.split('.').map(Number);
  requireSafe(a === x && (y > b || (y === b && z > c)), 'Major version change or downgrade');
}

function checkManifest(before, after) {
  const { devDependencies: oldDeps, ...oldConfig } = before;
  const { devDependencies: newDeps, ...newConfig } = after;
  requireSafe(same(oldConfig, newConfig) && same(Object.keys(oldDeps).sort(), Object.keys(newDeps).sort()),
    'Dependency list, override or project configuration changed');
  for (const [name, old] of Object.entries(oldDeps)) {
    const next = newDeps[name];
    if (old === next) continue;
    requireSafe(old.match(/^[~^]?/)[0] === next.match(/^[~^]?/)[0], 'Version range policy changed');
    compatible(old.replace(/^[~^]/, ''), next.replace(/^[~^]/, ''));
  }
}

export function checkNpm(before, after) {
  const { packages: old, ...a } = before;
  const { packages: next, ...b } = after;
  requireSafe(same(a,b), 'Lockfile format changed');
  checkManifest(old[''], next['']);
  let updates = 0;
  for (const [path, pkg] of Object.entries(next)) {
    if (!path || same(pkg, old[path])) continue;
    requireSafe(path.startsWith('node_modules/') && pkg.resolved?.startsWith('https://registry.npmjs.org/')
      && pkg.integrity?.startsWith('sha512-') && !pkg.link, 'Unexpected package source or missing integrity');
    if (!old[path]) continue;
    if (old[path].version !== pkg.version) {
      compatible(old[path].version, pkg.version);
      updates++;
    } else {
      requireSafe(old[path].resolved === pkg.resolved && old[path].integrity === pkg.integrity,
        'Package source changed at an unchanged version');
    }
  }
  requireSafe(updates, 'No compatible lockfile updates found');
}

export function checkActions(before, after) {
  const lines = before.split('\n'), next = after.split('\n');
  const action = /^(\s*(?:- )?uses: actions\/(?:checkout|setup-node|upload-artifact)@v)(\d+\.\d+\.\d+)$/;
  requireSafe(lines.length === next.length && before !== after, 'Unexpected workflow edits');
  lines.forEach((line, i) => {
    if (line === next[i]) return;
    const a = line.match(action), b = next[i].match(action);
    requireSafe(a && b && a[1] === b[1], 'Workflow change beyond an action version');
    compatible(a[2], b[2]);
  });
}

export async function review(run, repo, api) {
  if (run.event !== 'pull_request' || run.head_repository?.full_name !== repo ||
      !run.head_branch.startsWith('dependabot/') || run.path !== workflow) return;
  const head = run.head_sha;
  const branch = encodeURIComponent(repo.split('/')[0] + ':' + run.head_branch);
  const prs = await api('/pulls?state=open&base=main&head=' + branch);
  const pr = prs.find(p => p.head.sha === head && p.head.repo?.full_name === repo &&
    p.user.login === bot && p.head.ref === run.head_branch);
  if (!pr) return; // Superseded, closed or unrelated run.
  const path = '/pulls/' + pr.number;
  let merged = false;
  try {
    requireSafe(run.conclusion === 'success', 'Build, tests, audit or visual comparison did not pass');
    requireSafe(!pr.draft && !pr.labels.some(l => l.name === 'hold'), 'Draft or held for review');
    const base = (await api('/commits/main')).sha;
    const { jobs } = await api('/actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs');
    const build = jobs.find(job => job.name === 'build' && job.conclusion === 'success');
    for (const name of ['Verify production build through Wrangler', 'Audit and compare against ' + base]) {
      requireSafe(build?.steps.some(s => s.name === name && s.conclusion === 'success'), 'Missing required test step');
    }
    const commits = await api(path + '/commits?per_page=100');
    requireSafe(commits.length > 0 && commits.at(-1).sha === head &&
      commits.every(c => c.author?.login === bot && c.commit.verification.verified),
      'Expected signed Dependabot commits only');
    const files = await api(path + '/files?per_page=100');
    requireSafe(files.length && files.every(f => f.status === 'modified'), 'Files added, removed or renamed');
    const read = async (file, sha) => Buffer.from((await api('/contents/' + file + '?ref=' + sha)).content, 'base64').toString();
    const both = file => Promise.all([read(file, base), read(file, head)]);
    if (files.length === 1 && files[0].filename === workflow) {
      checkActions(...await both(workflow));
    } else {
      requireSafe(files.some(f => f.filename === 'package-lock.json') &&
        files.every(f => ['package-lock.json', 'package.json'].includes(f.filename)), 'Unexpected files changed');
      checkManifest(...(await both('package.json')).map(s => JSON.parse(s)));
      checkNpm(...(await both('package-lock.json')).map(s => JSON.parse(s)));
    }
    const current = await api(path);
    requireSafe(current.base.ref === 'main' && current.base.sha === base && current.head.sha === head &&
      current.changed_files === files.length && current.commits === commits.length && !current.draft &&
      !current.labels.some(l => l.name === 'hold') && current.mergeable === true &&
      current.mergeable_state === 'clean', 'Merge blocked or branch changed. Rebase and retest');
    const result = await api(path + '/merge', 'PUT', { sha: head, merge_method: 'squash' });
    requireSafe(result.merged, 'GitHub did not merge the update');
    merged = true;
    // Merges made using GITHUB_TOKEN do not trigger push workflows.
    await api('/actions/workflows/deploy.yml/dispatches', 'POST', { ref: 'main', inputs: { automatic: 'true' } });
    console.log('Merged and dispatched production checks for PR #' + pr.number);
  } catch (error) {
    const marker = '<!-- dependency-review-' + head + ' -->';
    const comments = await api('/issues/' + pr.number + '/comments?per_page=100');
    if (!comments.some(c => c.user.login === 'github-actions[bot]' && c.body.includes(marker))) {
      const reason = merged ? 'Merged but deployment dispatch failed. Check production.' :
        'Manual review needed. ' + error.message;
      await api('/issues/' + pr.number + '/comments', 'POST', {
        body: marker + '\n@JustinSmethers ' + reason + '\n\n[Build and tests](' + run.html_url + ')'
      });
    }
    if (merged || error.message.startsWith('GitHub API')) throw error;
    console.log(error.message);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_EVENT_PATH, GITHUB_REPOSITORY, GH_TOKEN } = process.env;
  const { workflow_run } = JSON.parse(readFileSync(GITHUB_EVENT_PATH));
  await review(workflow_run, GITHUB_REPOSITORY, async (path, method = 'GET', data) => {
    const res = await fetch('https://api.github.com/repos/' + GITHUB_REPOSITORY + path, {
      method, headers: { Authorization: 'Bearer ' + GH_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(data), redirect: 'error', signal: AbortSignal.timeout(30000)
    });
    if (!res.ok) throw Error('GitHub API returned HTTP ' + res.status + ' during ' + method);
    const text = await res.text();
    return text && JSON.parse(text);
  });
}
