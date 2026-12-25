import assert from 'node:assert/strict';
import { test } from 'node:test';
import { describeAccess } from '../lib/access.mjs';
import { BuildError, readRepo } from '../lib/read.mjs';
import { catalogRepo, onePlugin } from './helpers.mjs';

const access = (...args) => describeAccess(readRepo(onePlugin(...args)).plugins[0]);
const md = fields => `---\ndescription: d\n${fields}\n---\nBody\n`;
const hook = (command, matcher = 'Bash') => ({ PreToolUse: [{ matcher, hooks: [{ type: 'command', command }] }] });

test('agent tools', () => {
  const { agents } = access({
    'agents/all.md': md('disallowedTools: Write'),
    'agents/list.md': md('tools:\n  - Read\n  - Grep'),
    'agents/text.md': md('tools: Read, Bash(git log *), Grep'),
  });
  assert.deepEqual(agents, [
    { name: 'all', tools: null, disallowed: ['Write'] },
    { name: 'list', tools: ['Read', 'Grep'], disallowed: [] },
    { name: 'text', tools: ['Read', 'Bash(git log *)', 'Grep'], disallowed: [] },
  ]);
});

test('skill allowed tools, separated by spaces or commas', () => {
  const { skills } = access({ 'skills/x/SKILL.md': md('allowed-tools: Read Bash(git status *), Grep') });
  assert.deepEqual(skills, [{ name: 'x', allowed: ['Read', 'Bash(git status *)', 'Grep'] }]);
});

test('finds skill commands', () => {
  const { commands } = access({ 'skills/x/SKILL.md': `${md('name: x')}\nState: !\`git status\`\n\n\`\`\`!\nnode -v\nnpm -v\n\`\`\`\n` });
  assert.deepEqual(commands, [{ skill: 'x', command: 'git status' }, { skill: 'x', command: 'node -v\nnpm -v' }]);
});

test('finds hooks in every location', () => {
  const { hooks } = access({
    'hooks/hooks.json': { hooks: hook('from-file') },
    'skills/x/SKILL.md': md('hooks:\n  PreToolUse:\n    - matcher: Bash\n      hooks:\n        - type: command\n          command: from-skill'),
  }, { plugin: { hooks: hook('from-manifest') }, entry: { hooks: hook('from-catalog') } });
  assert.deepEqual(hooks.map(h => [h.source, h.target]), [
    ['hooks/hooks.json', 'from-file'], ['plugin.json', 'from-manifest'], ['marketplace.json', 'from-catalog'], ['skill x', 'from-skill'],
  ]);
  assert.deepEqual([hooks[0].event, hooks[0].matcher, hooks[0].type], ['PreToolUse', 'Bash', 'command']);
});

test('describes every hook type and reports unknown ones', () => {
  const { hooks, notAnalyzed } = access({ 'hooks/hooks.json': { hooks: { Stop: [{ hooks: [
    { type: 'command', command: 'run', args: ['a', 'b'] }, { type: 'http', url: 'https://example.com' },
    { type: 'prompt', prompt: 'Check it' }, { type: 'agent', prompt: 'Verify it' },
    { type: 'mcp_tool', server: 'db', tool: 'query' }, { type: 'future' },
  ] }] }, modules: ['./mod.js'] } });
  assert.deepEqual(hooks.map(h => h.target), ['run a b', 'https://example.com', 'Check it', 'Verify it', 'db: query']);
  assert.equal(hooks[0].matcher, null);
  assert.deepEqual(notAnalyzed, ['hook type "future" in hooks/hooks.json', '"modules" in hooks/hooks.json']);
});

test('finds MCP servers in every location', () => {
  const { mcp } = access({ '.mcp.json': { mcpServers: { one: { command: 'npx', args: ['-y', 'x'] } } } }, {
    plugin: { mcpServers: { two: { url: 'https://example.com/mcp' } } },
    entry: { mcpServers: { three: { command: 'three' } } },
  });
  assert.deepEqual(mcp, [
    { name: 'one', target: 'npx -y x' }, { name: 'two', target: 'https://example.com/mcp' }, { name: 'three', target: 'three' },
  ]);
});

test('.mcp.json without the mcpServers wrapper', () => {
  assert.deepEqual(access({ '.mcp.json': { one: { command: 'x' } } }).mcp, [{ name: 'one', target: 'x' }]);
});

test('lists scripts wherever they are', () => {
  const { scripts, notAnalyzed } = access({
    'scripts/a.sh': '', 'bin/b': '', 'hooks/c.sh': '', 'skills/x/SKILL.md': md('name: x'), 'skills/x/run.py': '', 'skills/x/notes.md': '',
  });
  assert.deepEqual(scripts, ['bin/b', 'hooks/c.sh', 'scripts/a.sh', 'skills/x/run.py']);
  assert.deepEqual(notAnalyzed, []);
});

test('unknown folders, files and fields are not analyzed', () => {
  const { notAnalyzed } = access({ 'monitors/m.json': '{}', 'commands/a.md': '', 'commands/b.md': '', 'package.json': '{}', 'skills/a/b/SKILL.md': '' }, {
    plugin: { lspServers: {}, userConfig: {} }, entry: { channels: {} },
  });
  assert.deepEqual(notAnalyzed.sort(), [
    '"channels" in marketplace.json', '"lspServers" in plugin.json', '"userConfig" in plugin.json',
    'commands/', 'monitors/', 'package.json', 'skills/a/b/SKILL.md',
  ]);
});

test('malformed hooks and MCP servers fail the build', () => {
  assert.throws(() => access({ 'hooks/hooks.json': '{' }), BuildError);
  assert.throws(() => access({ 'hooks/hooks.json': { hooks: { Stop: 'x' } } }), BuildError);
  assert.throws(() => access({ '.mcp.json': { mcpServers: { a: 'x' } } }), BuildError);
});

test('the current plugins have nothing unanalyzed', () => {
  for (const plugin of readRepo(catalogRepo()).plugins) assert.deepEqual(describeAccess(plugin).notAnalyzed, [], plugin.name);
});
