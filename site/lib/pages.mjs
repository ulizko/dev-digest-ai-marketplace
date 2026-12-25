import { html, raw } from './html.mjs';
import { renderMarkdown, sourceUrl } from './markdown.mjs';

const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'";
const TITLE = 'Dev Digest AI Marketplace';
const TYPES = [['all', 'All'], ['plugin', 'Plugins'], ['skill', 'Skills'], ['agent', 'Agents'], ['doc', 'Docs']];

export function homePage(site) {
  const { artifacts, repo } = site;
  const count = type => artifacts.filter(item => type === 'all' || item.type === type).length;
  return layout(site, { title: TITLE, description: 'Search Claude Code plugins, skills and agents by what you need to do.' }, html`
    <section class="search">
      <h1><label for="q">What do you need?</label></h1>
      <noscript><p>Search needs JavaScript. Everything in the marketplace is listed below.</p></noscript>
      <div class="js-only">
        <input id="q" type="search" autocomplete="off" spellcheck="false" maxlength="200" placeholder="I need a skill for reviewing architecture">
        <div id="types" role="group" aria-label="Filter by type">
          ${TYPES.map(([type, label]) => html`<button type="button" data-type="${type}" aria-pressed="${type === 'all'}">${label} <span class="count">${count(type)}</span></button>`)}
        </div>
        <p id="status" role="status" aria-live="polite"></p>
      </div>
    </section>
    <ul id="results" class="cards">${artifacts.map(item => card(site, item))}</ul>
    <section id="empty" hidden>
      <h2>Nothing matches</h2>
      <p>Try fewer words, or different ones: the search looks for words, not meaning.</p>
      <p><a class="request" href="https://github.com/${repo}/issues/new">Request it on GitHub</a>. This opens a public issue that you can edit before you send it.</p>
    </section>`);
}

function card(site, item) {
  const plugin = item.plugin && site.details.get(item.plugin);
  const others = plugin?.dependencies.installs.length ?? 0;
  const target = item.url ? site.base + item.url : sourceUrl(site, item.path);
  return html`
    <li class="card" data-id="${item.id}" data-type="${item.type}">
      <p class="kind">${item.type}</p>
      <h2><a href="${target}">${item.name}</a></h2>
      <p class="description">${item.description}</p>
      <p class="snippet" hidden></p>
      ${plugin && html`<p class="meta">${item.type === 'plugin' ? `Version ${plugin.version}` : `In ${plugin.name}`}${others > 0 && ` · installs ${others} more ${others === 1 ? 'plugin' : 'plugins'}`}</p>
        ${plugin.dependencies.removed.length ? html`<p class="notice">This plugin can't be installed now.</p>` : copyButton(installCommands(site, plugin), 'Copy install command', item.name)}`}
    </li>`;
}

export function artifactPage(site, item) {
  const plugin = site.details.get(item.plugin);
  const siblings = [plugin.artifact, ...plugin.skills, ...plugin.agents].filter(other => other !== item);
  return layout(site, { title: `${item.name} · ${TITLE}`, description: item.description }, html`
    <article>
      <p class="kind">${item.type}</p>
      <h1>${item.name}</h1>
      <p class="description">${item.description}</p>
      <p class="meta">${item.type !== 'plugin' && html`In <a href="${site.base}${plugin.artifact.url}">${plugin.name}</a> · `}Version ${plugin.version}${owner(plugin)} · <a href="${sourceUrl(site, item.path)}">Source on GitHub</a></p>
      ${installSection(site, item, plugin)}
      ${useSection(site, item, siblings)}
      ${item.type === 'plugin' && compatibilitySection(site, plugin)}
      ${dependencySection(site, plugin)}
      ${accessSection(site, plugin)}
      <section class="content">
        <h2>Content</h2>
        ${plugin.dependencies.removed.length
          ? html`<p>Hidden while the plugin can't be installed. <a href="${sourceUrl(site, item.path)}">Read it on GitHub</a>.</p>`
          : raw(renderMarkdown(item.body, { path: item.type === 'plugin' ? `${item.path}/README.md` : item.path, repo: site.repo, commit: site.commit }))}
      </section>
    </article>`);
}

export function releasesPage(site, releases) {
  return layout(site, { title: `What's new · ${TITLE}`, description: 'Released versions of every plugin, newest first.' }, html`
    <article>
      <h1>What's new</h1>
      ${releases.map(({ plugin, version, date, notes }) => html`
        <section>
          <h2><a href="${site.base}${plugin.artifact.url}">${plugin.name}</a> ${version}</h2>
          <p class="meta"><time datetime="${date}">${date}</time></p>
          ${notes ? raw(renderMarkdown(notes, { path: `${plugin.folder}/CHANGELOG.md`, repo: site.repo, commit: site.commit })) : html`<p>No release notes.</p>`}
        </section>`)}
    </article>`);
}

export function gettingStartedPage(site) {
  const plugin = `<plugin>@${site.marketplace}`;
  const step = (title, name, command, ...text) => html`
    <section>
      <h2>${title}</h2>
      ${text.map(line => html`<p>${line}</p>`)}
      <div class="command"><pre><code>${command}</code></pre>${copyButton(command, 'Copy', name)}</div>
    </section>`;
  return layout(site, { title: `Getting started · ${TITLE}`, description: 'Add the marketplace, then install, update and remove its plugins.' }, html`
    <article>
      <h1>Getting started</h1>
      <p>Run these commands in a terminal. In a Claude Code session, <code>/plugin</code> opens the same actions as a menu.</p>
      ${step('Add the marketplace', 'add command', `claude plugin marketplace add ${site.repo}`, 'You need this once.')}
      ${step('Install a plugin', 'install command', `claude plugin install ${plugin}`,
        html`<a href="${site.base}">Find a plugin</a>, check on its page what it can access, and copy its command. Its dependencies are installed too.`)}
      <section>
        <h2>Use it</h2>
        <p>Type <code>/&lt;plugin&gt;:&lt;skill&gt;</code> to run a skill, or <code>@agent-&lt;plugin&gt;:&lt;agent&gt;</code> to call an agent. Each plugin page lists them. In a session that was already open, run <code>/reload-plugins</code> first.</p>
      </section>
      ${step('Update', 'update commands', `claude plugin marketplace update ${site.marketplace}\nclaude plugin update ${plugin}`,
        html`New versions are listed in <a href="${site.base}whats-new/">What's new</a>.`)}
      ${step('Remove', 'remove command', `claude plugin uninstall ${plugin} --prune`,
        html`<code>--prune</code> also removes dependencies that nothing else needs.`)}
    </article>`);
}

export function missingPage(site) {
  return layout(site, { title: `Page not found · ${TITLE}`, description: 'This page does not exist.' }, html`
    <h1>Page not found</h1>
    <p>The plugin may have been removed from the marketplace. If you have it installed, check the <a href="https://github.com/${site.repo}/security/advisories">security advisories</a>.</p>
    <p><a href="${site.base}">Search the marketplace</a></p>`);
}

const installCommands = (site, plugin) => `claude plugin marketplace add ${site.repo}\nclaude plugin install ${plugin.name}@${site.marketplace}`;

const copyButton = (text, label, name) => html`<button type="button" class="copy js-only" data-copy="${text}"${name && html` aria-label="${label}: ${name}"`}>${label}</button>`;

function installSection(site, item, plugin) {
  const { removed } = plugin.dependencies;
  const command = installCommands(site, plugin);
  return html`
    <section>
      <h2>Install</h2>
      ${removed.length
        ? html`<p class="notice">This plugin can't be installed now: it depends on ${removed.join(', ')}, which was removed from the marketplace.</p>`
        : html`<div class="command"><pre><code>${command}</code></pre>${copyButton(command, 'Copy', 'install command')}</div>`}
      ${item.type !== 'plugin' && !removed.length && html`<p>This installs the whole ${plugin.name} plugin, not just this ${item.type}.</p>`}
    </section>`;
}

const owner = ({ owner: by }) => by && html` · By ${by.url ? html`<a href="${by.url}">${by.name}</a>` : by.name}`;

function compatibilitySection(site, plugin) {
  const text = plugin.files.get('COMPATIBILITY.md')?.replace(/^\s*# .*\n/, '');
  return html`
    <section>
      <h2>Compatibility</h2>
      ${text ? raw(renderMarkdown(text, { path: `${plugin.folder}/COMPATIBILITY.md`, repo: site.repo, commit: site.commit })) : html`<p>Not stated.</p>`}
    </section>`;
}

function useSection(site, item, siblings) {
  const components = siblings.filter(other => other.type !== 'plugin');
  return html`
    ${item.invocation && html`<section><h2>Use</h2><p>In a session, type:</p><div class="command"><pre><code>${item.invocation}</code></pre>${copyButton(item.invocation, 'Copy', 'how to use it')}</div></section>`}
    ${components.length > 0 && html`
      <section>
        <h2>${item.type === 'plugin' ? 'What is inside' : 'Also in this plugin'}</h2>
        <ul>${components.map(other => html`<li><a href="${site.base}${other.url}">${other.name}</a> (${other.type})${other.invocation && html`: <code>${other.invocation}</code>`}</li>`)}</ul>
      </section>`}`;
}

function dependencySection(site, plugin) {
  const { installs } = plugin.dependencies;
  if (!installs.length) return '';
  return html`
    <section>
      <h2>Also installs</h2>
      <ul>${installs.map(({ name, range, outdated, unmet }) => html`
        <li><a href="${site.base}plugins/${name}/">${name}</a>${range && html` <code>${range}</code>`}
          ${outdated && html`<p class="notice">You will get an older version than the one described here. See the <a href="https://github.com/${site.repo}/tags">released versions</a>.</p>`}
          ${unmet && html`<p class="notice">The version described here is not in this range. See the <a href="https://github.com/${site.repo}/tags">released versions</a>.</p>`}
        </li>`)}</ul>
    </section>`;
}

function accessSection(site, plugin) {
  const { agents, skills, commands, hooks, mcp, scripts, notAnalyzed } = plugin.access;
  const allowed = skills.filter(skill => skill.allowed.length);
  const { installs } = plugin.dependencies;
  const group = (title, items) => items.length > 0 && html`<h3>${title}</h3><ul>${items.map(item => html`<li>${item}</li>`)}</ul>`;
  return html`
    <section class="access">
      <h2>What ${plugin.name} can access</h2>
      ${notAnalyzed.length > 0 && html`<p class="notice">This list is incomplete: the plugin contains parts that this site can't analyze.</p>`}
      ${group('Agents', agents.map(agent => html`<strong>${agent.name}</strong>: ${agentTools(agent)}`))}
      ${group('Skills', allowed.map(skill => html`<strong>${skill.name}</strong>. Can use without asking: ${skill.allowed.join(', ')}`))}
      ${group('Runs when the skill is used', commands.map(({ skill, command }) => html`<strong>${skill}</strong>: <code>${command}</code>`))}
      ${group('Runs automatically (hooks)', hooks.map(hook => html`<strong>${hook.event}</strong>${hook.matcher && html` for <code>${hook.matcher}</code>`}, ${hook.type.replace('_', ' ')}: <code>${hook.target}</code> (${hook.source})${otherSettings(hook)}`))}
      ${group('MCP servers', mcp.map(server => html`<strong>${server.name}</strong>: <code>${server.target}</code>${otherSettings(server)}`))}
      ${group('Scripts', scripts.map(file => html`<a href="${sourceUrl(site, `${plugin.folder}/${file}`)}">${file}</a>`))}
      ${group('Not analyzed', notAnalyzed)}
      ${!commands.length && !hooks.length && !mcp.length && !scripts.length && !notAnalyzed.length && html`<p>No hooks, MCP servers or scripts found.</p>`}
      ${installs.length > 0 && html`<p>Plugins installed with it have their own access: ${installs.map(({ name }, index) => html`${index > 0 && ', '}<a href="${site.base}plugins/${name}/">${name}</a>`)}.</p>`}
      <p>Collected automatically from the plugin's files. This is not a security review. <a href="${sourceUrl(site, plugin.folder)}">Read the source before you install</a>.</p>
    </section>`;
}

const otherSettings = ({ settings }) => settings.length > 0 && html`, also sets: ${settings.join(', ')}`;

function agentTools({ tools, disallowed }) {
  const except = disallowed.length ? `, except ${disallowed.join(', ')}` : '';
  if (tools === null) return `All tools available to agents${except}`;
  return tools.length ? tools.filter(tool => !disallowed.includes(tool)).join(', ') : 'No tools';
}

function layout(site, { title, description }, content) {
  const { base, repo, commit } = site;
  return `<!doctype html>\n${html`<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="${POLICY}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${description}">
  <title>${title}</title>
  <link rel="icon" href="${base}assets/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${base}assets/style.css">
  <script type="module" src="${base}assets/app.js"></script>
</head>
<body data-base="${base}" data-repo="${repo}">
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <a href="${base}">${TITLE}</a>
    <nav aria-label="Site"><a href="${base}getting-started/">Getting started</a> <a href="${base}whats-new/">What's new</a> <a href="https://github.com/${repo}">GitHub</a></nav>
  </header>
  <main id="main">${content}</main>
  <p id="copied" class="visually-hidden" role="status"></p>
  <footer><p>Built from <a href="https://github.com/${repo}/commit/${commit}">${commit.slice(0, 7)}</a>. Plugins run code with your user privileges: <a href="https://github.com/${repo}/blob/${commit}/docs/SECURITY.md">what to check before you install</a>.</p></footer>
</body>
</html>`}\n`;
}
