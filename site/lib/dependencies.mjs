import semver from 'semver';
import { BuildError } from './read.mjs';

export function resolveDependencies(plugin, plugins, marketplace) {
  const byName = new Map(plugins.map(item => [item.name, item]));
  const ranges = new Map();
  const removed = new Set();
  const queue = new Set([plugin]);
  for (const current of queue) collect(current);

  const installs = [...ranges].map(([name, wanted]) => ({
    name,
    range: [...wanted].join(' and ') || null,
    ...compare(byName.get(name).version, [...wanted]),
  }));
  return { installs, removed: [...removed] };

  function compare(version, wanted) {
    const missed = wanted.filter(range => !semver.satisfies(version, range));
    const outdated = missed.length > 0 && missed.every(range => semver.gtr(version, range));
    return { outdated, unmet: missed.length > 0 && !outdated };
  }

  function collect(current) {
    for (const { name, range, marketplace: source } of current.dependencies) {
      const file = `${current.folder}/.claude-plugin/plugin.json`;
      if (source && source !== marketplace.name) throw new BuildError(file, `dependency "${name}" is from another marketplace, which the site does not support yet`);
      if (!byName.has(name)) {
        if (marketplace.renames?.[name] !== null) throw new BuildError(file, `dependency "${name}" is not in the marketplace`);
        removed.add(name);
        continue;
      }
      if (name !== plugin.name) {
        if (!ranges.has(name)) ranges.set(name, new Set());
        if (range) ranges.get(name).add(range);
      }
      queue.add(byName.get(name));
    }
  }
}
