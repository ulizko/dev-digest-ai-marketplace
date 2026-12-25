import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { describeAccess } from './lib/access.mjs';
import { resolveDependencies } from './lib/dependencies.mjs';
import { artifactPage, gettingStartedPage, homePage, missingPage, releasesPage } from './lib/pages.mjs';
import { BuildError, readRepo } from './lib/read.mjs';
import { readReleases } from './lib/releases.mjs';

const HOME_LIMIT = 300_000;
const here = import.meta.dirname;
const ASSETS = {
  'assets/app.js': 'assets/app.js',
  'assets/icon.svg': 'assets/icon.svg',
  'assets/style.css': 'assets/style.css',
  'assets/search.js': 'lib/search.mjs',
  'assets/minisearch.js': 'node_modules/minisearch/dist/es/index.js',
};

export function build({ root, out, base, repo, commit }) {
  const { marketplace, plugins, artifacts, warnings } = readRepo(root);
  const details = new Map(plugins.map(plugin => [plugin.name, {
    ...plugin,
    dependencies: resolveDependencies(plugin, plugins, marketplace),
    access: describeAccess(plugin),
  }]));
  const site = { base, repo, commit, marketplace: marketplace.name, artifacts, details };

  const home = {
    'index.html': homePage(site),
    'search.json': JSON.stringify(artifacts.map(({ id, type, name, description, text }) => ({ id, type, name, description, text }))),
  };
  for (const [target, source] of Object.entries(ASSETS)) home[target] = fs.readFileSync(path.join(here, source), 'utf8');
  const homeBytes = Object.values(home).reduce((total, content) => total + zlib.gzipSync(content, { level: 9 }).length, 0);
  if (homeBytes >= HOME_LIMIT) throw new BuildError('index.html', `the home page needs ${homeBytes} compressed bytes, the limit is ${HOME_LIMIT}`);

  const output = {
    ...home,
    '404.html': missingPage(site),
    'whats-new/index.html': releasesPage(site, readReleases(root, plugins)),
    'getting-started/index.html': gettingStartedPage(site),
  };
  for (const item of artifacts) if (item.url) output[`${item.url}index.html`] = artifactPage(site, item);

  fs.rmSync(out, { recursive: true, force: true });
  for (const [file, content] of Object.entries(output)) {
    fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
    fs.writeFileSync(path.join(out, file), content);
  }
  return { files: Object.keys(output), homeBytes, warnings };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.dirname(here);
  try {
    const { files, homeBytes, warnings } = build({
      root,
      out: path.join(here, 'dist'),
      base: process.env.BASE ?? '/dev-digest-ai-marketplace/',
      repo: process.env.GITHUB_REPOSITORY ?? 'ulizko/dev-digest-ai-marketplace',
      commit: process.env.GITHUB_SHA ?? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    });
    for (const warning of warnings) console.warn(`Warning: ${warning}`);
    console.log(`Built ${files.length} files. Home page: ${homeBytes} compressed bytes.`);
  } catch (error) {
    if (!(error instanceof BuildError)) throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
