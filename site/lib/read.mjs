import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import semver from 'semver';
import YAML from 'yaml';

export class BuildError extends Error {
  constructor(file, reason) {
    super(`${file}: ${reason}`);
  }
}

const CATALOG = '.claude-plugin/marketplace.json';
const MANIFEST = '.claude-plugin/plugin.json';
const SAFE_NAME = /^[a-z0-9][a-z0-9._-]*$/i;
const PATH_FIELDS = ['skills', 'agents', 'commands', 'hooks', 'mcpServers', 'lspServers', 'outputStyles', 'themes'];
const SEARCHABLE_FILE = 50_000;
const TYPES = ['plugin', 'skill', 'agent', 'doc'];

export function readRepo(root) {
  const files = trackedFiles(root);
  const read = file => readText(root, files, file);
  const marketplace = parseJson(CATALOG, read(CATALOG));
  requireText(CATALOG, marketplace, 'name');
  if (!Array.isArray(marketplace.plugins)) throw new BuildError(CATALOG, 'plugins must be a list');

  const plugins = marketplace.plugins.map(entry => readPlugin(entry, files, read, marketplace.owner));
  const artifacts = [...plugins.flatMap(p => [p.artifact, ...p.skills, ...p.agents]), ...readDocs(files, read)];
  rejectDuplicates(artifacts);
  artifacts.sort((a, b) => TYPES.indexOf(a.type) - TYPES.indexOf(b.type) || a.name.localeCompare(b.name, 'en'));
  return { marketplace, plugins, artifacts, warnings: unlistedFolders(files, plugins) };
}

function trackedFiles(root) {
  const listing = execFileSync('git', ['ls-files', '-s', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const modes = new Map(listing.split('\0').filter(Boolean).map(line => {
    const [meta, file] = line.split('\t');
    return [file, meta.slice(0, 6)];
  }));
  const files = new Map();
  for (const [file, mode] of modes) {
    if (mode === '160000') throw new BuildError(file, 'submodules are not supported');
    expand(file, file, []);
  }
  return files;

  function expand(visible, actual, chain) {
    if (modes.get(actual) !== '120000') {
      files.set(visible, actual);
      return;
    }
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(actual), fs.readlinkSync(path.join(root, actual))));
    const inside = [...modes.keys()].filter(file => file.startsWith(`${target}/`));
    if (chain.includes(actual) || actual.startsWith(`${target}/`)) throw new BuildError(visible, 'symlink points to itself');
    if (!modes.has(target) && !inside.length) throw new BuildError(visible, 'symlink must point to a tracked file in this repository');
    const next = [...chain, actual];
    if (modes.has(target)) expand(visible, target, next);
    for (const file of inside) expand(visible + file.slice(target.length), file, next);
  }
}

function readText(root, files, file) {
  if (!files.has(file)) throw new BuildError(file, 'file is missing');
  const actual = path.join(fs.realpathSync(root), files.get(file));
  if (fs.realpathSync(actual) !== actual) throw new BuildError(file, 'is a symlink on disk but not in git');
  const content = fs.readFileSync(actual);
  if (content.includes(0)) return '';
  return content.toString('utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
}

export function parseJson(file, text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new BuildError(file, `invalid JSON: ${error.message}`);
  }
  if (!isObject(value)) throw new BuildError(file, 'must be a JSON object');
  return value;
}

function parseMarkdown(file, text) {
  const match = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!match) return { frontmatter: {}, body: text };
  let frontmatter;
  try {
    frontmatter = YAML.parse(match[1]);
  } catch (error) {
    throw new BuildError(file, `invalid frontmatter: ${error.message}`);
  }
  if (!isObject(frontmatter)) throw new BuildError(file, 'frontmatter must contain named fields');
  return { frontmatter, body: match[2] };
}

function readPlugin(entry, files, read, marketplaceOwner) {
  if (!isObject(entry)) throw new BuildError(CATALOG, 'every plugin must be an object');
  requireName(CATALOG, entry.name);
  const { source } = entry;
  if (typeof source !== 'string' || !/^\.\/[^\\]+$/.test(source) || source.split('/').includes('..')) {
    throw new BuildError(CATALOG, `source of "${entry.name}" must be a folder in this repository, such as "./plugins/${entry.name}"`);
  }
  const folder = path.posix.normalize(source).replace(/\/$/, '');
  const manifestFile = `${folder}/${MANIFEST}`;
  const manifest = parseJson(manifestFile, read(manifestFile));
  requireText(manifestFile, manifest, 'description');
  if (manifest.name !== entry.name) throw new BuildError(manifestFile, `name must be "${entry.name}", as in ${CATALOG}`);
  if (!semver.valid(manifest.version)) throw new BuildError(manifestFile, 'version must be a semantic version such as 1.0.0');
  rejectCustomPaths(manifestFile, manifest);
  rejectCustomPaths(CATALOG, entry);

  const contents = new Map();
  for (const file of files.keys()) {
    if (file.startsWith(`${folder}/`)) contents.set(file.slice(folder.length + 1), read(file));
  }
  const context = { plugin: entry.name, folder, contents };
  const skillFiles = [...contents.keys()].filter(file => /^skills\/[^/]+\/SKILL\.md$/.test(file));
  const agentFiles = [...contents.keys()].filter(file => /^agents\/.+\.md$/.test(file));
  return {
    name: entry.name,
    version: manifest.version,
    description: manifest.description,
    owner: readOwner(manifest.author ?? marketplaceOwner),
    entry,
    manifest,
    folder,
    files: contents,
    dependencies: readDependencies(manifestFile, manifest, CATALOG, entry),
    artifact: pluginArtifact(context, manifest),
    skills: skillFiles.map(file => skillArtifact(context, file)),
    agents: agentFiles.map(file => agentArtifact(context, file)),
  };
}

function readOwner(owner) {
  const { name, url } = typeof owner === 'string' ? { name: owner } : owner ?? {};
  return name ? { name, url: /^https?:\/\//i.test(url) ? url : null } : null;
}

function pluginArtifact({ plugin, folder, contents }, manifest) {
  const body = contents.get('README.md') ?? manifest.description;
  const others = [...contents].filter(([file]) => !/^(README\.md$|\.claude-plugin\/|skills\/|agents\/)/.test(file));
  return {
    id: `plugin:${folder}`,
    type: 'plugin',
    name: plugin,
    description: manifest.description,
    body,
    text: joinText(body, (manifest.keywords ?? []).join(' '), ...searchable(others)),
    frontmatter: {},
    plugin,
    path: folder,
    url: `plugins/${plugin}/`,
    invocation: null,
  };
}

function skillArtifact(context, file) {
  const folder = path.posix.dirname(file);
  const supporting = [...context.contents].filter(([name]) => name.startsWith(`${folder}/`) && name !== file);
  const artifact = markdownArtifact(context, 'skill', file, path.posix.basename(folder), searchable(supporting));
  return {
    ...artifact,
    url: `plugins/${context.plugin}/skills/${artifact.name}/`,
    invocation: artifact.frontmatter['user-invocable'] === false ? null : `/${context.plugin}:${artifact.name}`,
  };
}

function agentArtifact(context, file) {
  const artifact = markdownArtifact(context, 'agent', file, path.posix.basename(file, '.md'), []);
  const address = [...file.split('/').slice(1, -1), artifact.name];
  address.forEach(part => requireName(artifact.path, part));
  return {
    ...artifact,
    url: `plugins/${context.plugin}/agents/${address.join('/')}/`,
    invocation: `@agent-${[context.plugin, ...address].join(':')}`,
  };
}

function markdownArtifact({ plugin, folder, contents }, type, file, fallbackName, supporting) {
  const source = `${folder}/${file}`;
  const { frontmatter, body } = parseMarkdown(source, contents.get(file));
  const name = frontmatter.name ?? fallbackName;
  requireName(source, name);
  requireText(source, frontmatter, 'description');
  return {
    id: `${type}:${source}`,
    type,
    name,
    description: frontmatter.description.trim(),
    body,
    text: joinText(body, ...supporting),
    frontmatter,
    plugin,
    path: source,
  };
}

function readDocs(files, read) {
  return [...files.keys()].filter(file => /^(README\.md|CONTRIBUTING\.md|docs\/[^/]+\.md)$/.test(file)).map(file => {
    const body = read(file);
    return {
      id: `doc:${file}`,
      type: 'doc',
      name: file,
      description: firstParagraph(body),
      body,
      text: body,
      frontmatter: {},
      plugin: null,
      path: file,
      url: null,
      invocation: null,
    };
  });
}

function readDependencies(manifestFile, manifest, catalogFile, entry) {
  return [[manifestFile, manifest.dependencies], [catalogFile, entry.dependencies]].flatMap(([file, list = []]) => {
    if (!Array.isArray(list)) throw new BuildError(file, 'dependencies must be a list');
    return list.map(item => {
      const dependency = typeof item === 'string' ? { name: item } : item;
      if (!isObject(dependency) || typeof dependency.name !== 'string') throw new BuildError(file, 'every dependency needs a name');
      const [name, marketplace = dependency.marketplace] = dependency.name.split('@');
      const range = dependency.version ?? null;
      if (range !== null && !semver.validRange(range)) throw new BuildError(file, `"${range}" is not a valid version range`);
      return { name, range, marketplace: marketplace ?? null };
    });
  });
}

function rejectDuplicates(artifacts) {
  const seen = new Map();
  for (const { url, path: file } of artifacts) {
    if (!url) continue;
    const key = url.toLowerCase();
    if (seen.has(key)) throw new BuildError(file, `has the same name as ${seen.get(key)}`);
    seen.set(key, file);
  }
}

function rejectCustomPaths(file, fields) {
  const custom = PATH_FIELDS.find(key => typeof fields[key] === 'string' || Array.isArray(fields[key]));
  if (custom) throw new BuildError(file, `custom "${custom}" paths are not supported by the site yet`);
}

function unlistedFolders(files, plugins) {
  const folders = new Set([...files.keys()].filter(file => /^plugins\/[^/]+\//.test(file)).map(file => file.split('/').slice(0, 2).join('/')));
  const listed = plugins.map(plugin => plugin.folder);
  return [...folders]
    .filter(folder => !listed.some(item => item === folder || item.startsWith(`${folder}/`)))
    .map(folder => `${folder}: not in ${CATALOG}, left out of the site`);
}

function requireName(file, name) {
  if (typeof name !== 'string' || !SAFE_NAME.test(name)) {
    throw new BuildError(file, `"${name}" is not a valid name: use letters, digits, ".", "_" and "-"`);
  }
}

function requireText(file, fields, key) {
  if (typeof fields[key] !== 'string' || !fields[key].trim()) throw new BuildError(file, `${key} is missing`);
}

function firstParagraph(markdown) {
  const paragraph = markdown.split(/\n\s*\n/).map(block => block.trim()).find(block => block && !/^(#|```|\||[-*] |>)/.test(block)) ?? '';
  return paragraph.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').replace(/\s+/g, ' ');
}

const searchable = files => files.map(([, text]) => text).filter(text => text.length <= SEARCHABLE_FILE);
const joinText = (...parts) => parts.filter(Boolean).join('\n\n');
export const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value);
