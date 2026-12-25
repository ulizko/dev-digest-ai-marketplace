import { BuildError, isObject, parseJson } from './read.mjs';

const DESCRIPTIVE = [
  '$schema', 'name', 'version', 'description', 'displayName', 'author', 'homepage', 'repository', 'license', 'keywords',
  'dependencies', 'engines', 'defaultEnabled', 'hooks', 'mcpServers',
  'metadata', 'icon', 'documentationUrl', 'supportUrl', 'privacyPolicyUrl', 'termsOfServiceUrl',
];
const ENTRY_ONLY = ['source', 'category', 'tags', 'strict', 'relevance'];
const AGENT_FIELDS = [
  'name', 'description', 'tools', 'disallowedTools', 'memory', 'model', 'maxTurns', 'autoCompactWindow', 'skills', 'background',
  'omitClaudeMd', 'effort', 'isolation', 'color', 'experimental', 'permissionMode', 'mcpServers', 'hooks', 'initialPrompt',
];
const SKILL_FIELDS = [
  'name', 'description', 'when_to_use', 'argument-hint', 'arguments', 'disable-model-invocation', 'user-invocable', 'allowed-tools',
  'disallowed-tools', 'model', 'effort', 'context', 'agent', 'background', 'hooks', 'paths', 'shell', 'metadata', 'license', 'compatibility',
];
const HOOK_SHOWN = ['type', 'command', 'args', 'url', 'prompt', 'server', 'tool'];
const SERVER_SHOWN = ['type', 'command', 'args', 'url'];
const MEMORY_TOOLS = ['Read', 'Write', 'Edit'];
const HOOK_TARGETS = {
  command: hook => [hook.command, ...(hook.args ?? [])].join(' '),
  http: hook => hook.url,
  prompt: hook => hook.prompt,
  agent: hook => hook.prompt,
  mcp_tool: hook => `${hook.server}: ${hook.tool}`,
};

export function describeAccess(plugin) {
  const { files, folder, manifest, entry } = plugin;
  const notAnalyzed = [];
  const hooks = [];
  const mcp = [];

  if (files.has('hooks/hooks.json')) {
    const file = `${folder}/hooks/hooks.json`;
    const { hooks: declared = {}, description, ...rest } = parseJson(file, files.get('hooks/hooks.json'));
    addHooks('hooks/hooks.json', file, declared);
    for (const key of Object.keys(rest)) notAnalyzed.push(`"${key}" in hooks/hooks.json`);
  }
  addHooks('plugin.json', `${folder}/.claude-plugin/plugin.json`, manifest.hooks);
  addHooks('marketplace.json', '.claude-plugin/marketplace.json', entry.hooks);
  for (const skill of plugin.skills) addHooks(`skill ${skill.name}`, skill.path, skill.frontmatter.hooks);

  if (files.has('.mcp.json')) {
    const file = `${folder}/.mcp.json`;
    const config = parseJson(file, files.get('.mcp.json'));
    addServers(file, config.mcpServers ?? config);
  }
  addServers(`${folder}/.claude-plugin/plugin.json`, manifest.mcpServers);
  addServers('.claude-plugin/marketplace.json', entry.mcpServers);

  notAnalyzed.push(...unknownFields(manifest, DESCRIPTIVE, 'plugin.json'));
  notAnalyzed.push(...unknownFields(entry, [...DESCRIPTIVE, ...ENTRY_ONLY], 'marketplace.json'));
  for (const agent of plugin.agents) notAnalyzed.push(...unknownFields(agent.frontmatter, AGENT_FIELDS, inPlugin(agent)));
  for (const skill of plugin.skills) notAnalyzed.push(...unknownFields(skill.frontmatter, SKILL_FIELDS, inPlugin(skill)));
  const { scripts, unknown } = classifyFiles(plugin);
  notAnalyzed.push(...unknown);

  return {
    agents: plugin.agents.map(({ name, frontmatter }) => ({
      name,
      tools: agentTools(frontmatter),
      disallowed: toolList(frontmatter.disallowedTools),
    })),
    skills: plugin.skills.map(({ name, frontmatter }) => ({ name, allowed: toolList(frontmatter['allowed-tools']) })),
    commands: plugin.skills.flatMap(skill => loadCommands(skill.body).map(command => ({ skill: skill.name, command }))),
    hooks,
    mcp,
    scripts,
    notAnalyzed,
  };

  function inPlugin(artifact) {
    return artifact.path.slice(folder.length + 1);
  }

  function addHooks(source, file, declared = {}) {
    if (!isObject(declared)) throw new BuildError(file, 'hooks must be an object');
    for (const [event, groups] of Object.entries(declared)) {
      if (!Array.isArray(groups)) throw new BuildError(file, `hooks for ${event} must be a list`);
      for (const group of groups) {
        if (!Array.isArray(group?.hooks)) throw new BuildError(file, `every ${event} entry needs a hooks list`);
        for (const hook of group.hooks) {
          const type = hook?.type;
          if (Object.hasOwn(HOOK_TARGETS, type)) hooks.push({ source, event, matcher: group.matcher || null, type, target: HOOK_TARGETS[type](hook), settings: otherFields(hook, HOOK_SHOWN) });
          else notAnalyzed.push(`hook type "${type}" in ${source}`);
        }
      }
    }
  }

  function addServers(file, servers = {}) {
    if (!isObject(servers)) throw new BuildError(file, 'mcpServers must be an object');
    for (const [name, server] of Object.entries(servers)) {
      if (!isObject(server)) throw new BuildError(file, `MCP server "${name}" must be an object`);
      const target = server.url ?? [server.command, ...(server.args ?? [])].filter(Boolean).join(' ');
      if (!target || server.headersHelper) notAnalyzed.push(`configuration of MCP server "${name}"`);
      mcp.push({ name, target, settings: otherFields(server, SERVER_SHOWN) });
    }
  }
}

function classifyFiles({ files, skills, folder }) {
  const skillFiles = new Set(skills.map(skill => skill.path.slice(folder.length + 1)));
  const scripts = [];
  const unknown = new Set();
  for (const file of [...files.keys()].sort()) {
    const [top, ...rest] = file.split('/');
    if (['README.md', 'CHANGELOG.md', 'COMPATIBILITY.md', 'LICENSE', 'LICENSE.md', '.mcp.json', 'hooks/hooks.json', '.claude-plugin/plugin.json'].includes(file)) continue;
    if (top === 'evals' && rest.length) continue;
    if (skillFiles.has(file) || /^agents\/.+\.md$/.test(file)) continue;
    if (['scripts', 'bin', 'hooks'].includes(top) && rest.length) scripts.push(file);
    else if (top === 'skills' && skillFiles.has(`skills/${rest[0]}/SKILL.md`) && !file.endsWith('/SKILL.md')) {
      if (!file.endsWith('.md')) scripts.push(file);
    } else if (['skills', 'agents', '.claude-plugin'].includes(top)) unknown.add(file);
    else unknown.add(rest.length ? `${top}/` : top);
  }
  return { scripts, unknown };
}

function loadCommands(body) {
  return [...body.matchAll(/^```!\s*\n([\s\S]*?)\n```|(?<!\S)!`([^`]+)`/gm)].map(match => match[1] ?? match[2]);
}

function agentTools({ tools, memory }) {
  if (tools == null) return null;
  return [...new Set([...toolList(tools), ...(memory ? MEMORY_TOOLS : [])])];
}

function toolList(value) {
  if (Array.isArray(value)) return value.map(String);
  return String(value ?? '').match(/[^\s,()]+(?:\([^)]*\))?/g) ?? [];
}

const otherFields = (fields, known) => Object.keys(fields).filter(key => !known.includes(key));
const unknownFields = (fields, known, source) => otherFields(fields, known).map(key => `"${key}" in ${source}`);
