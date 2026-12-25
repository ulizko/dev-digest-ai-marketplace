import { execFileSync } from 'node:child_process';
import { BuildError } from './read.mjs';

export function readReleases(root, plugins) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    throw new BuildError('.git', 'the release list needs the full git history, but this is a shallow clone');
  }
  return plugins.flatMap(plugin => {
    const file = `${plugin.folder}/.claude-plugin/plugin.json`;
    const commits = git('log', '--first-parent', '--reverse', '--diff-filter=d', '--format=%H %ct %cs', '--', file).split('\n').filter(Boolean);
    const releases = new Map();
    for (const line of commits) {
      const [hash, time, date] = line.split(' ');
      const version = versionIn(git('show', `${hash}:${file}`));
      if (version && !releases.has(version)) releases.set(version, { plugin, version, date, time: Number(time), notes: notesFor(plugin, version) });
    }
    return [...releases.values()];
  }).sort((a, b) => b.time - a.time || a.plugin.name.localeCompare(b.plugin.name, 'en'));
}

function versionIn(manifest) {
  try {
    return JSON.parse(manifest).version;
  } catch {
    return null;
  }
}

function notesFor(plugin, version) {
  const sections = (plugin.files.get('CHANGELOG.md') ?? '').split(/^## /m).slice(1);
  const section = sections.find(text => text.split(/\s/, 1)[0].replace(/^\[|\]$/g, '') === version);
  return section?.split('\n').slice(1).join('\n').trim() || null;
}
