# Catalog site

A static catalog of this marketplace on GitHub Pages. A developer finds a plugin, skill or agent, reads its documentation, sees what it installs and can access, and copies the install command. Installation itself stays in Claude Code.

Not included: a backend, accounts, ratings, download counters, analytics, semantic search, languages other than English.

## How it works

`site/build.mjs` reads the files tracked by git and writes plain HTML, CSS, JavaScript and `search.json` to `site/dist/`, which is not committed. There is no framework: the pages work without JavaScript, except search, filters and copy buttons.

- The catalog decides what is published. A plugin folder that isn't in `marketplace.json` is left out with a warning.
- `plugin.json` is the source of the version, description, author and dependencies.
- The site never becomes a second source of truth: plugin content comes from the repository at build time.

## Pages

| Address | Shows |
| --- | --- |
| `/` | search and all cards; `?q=<query>&type=<type>` keeps a search in the link |
| `/plugins/<plugin>/` | plugin page |
| `/plugins/<plugin>/skills/<skill>/` | skill page |
| `/plugins/<plugin>/agents/<agent>/` | agent page |
| `/whats-new/` | released versions of all plugins, newest first |
| `/getting-started/` | adding the marketplace; installing, using, updating and removing a plugin |

Any other address shows "Page not found".

### Plugin, skill and agent pages

- Name, description, version and source. The owner is the manifest `author`, otherwise the marketplace `owner`.
- **Install:** the commands with a copy button. A skill or agent page says that the whole plugin is installed.
- **Use:** how to start the skill or agent.
- **Compatibility**, on the plugin page: `COMPATIBILITY.md`, otherwise "Not stated".
- **Also installs:** direct and indirect dependencies with their ranges, and a warning when the version on `main` is outside a range. If a dependency was removed from the marketplace, the install command is hidden and the page says why.
- **What it can access:** agent tools, skill `allowed-tools`, commands that run on load, hooks, MCP servers and scripts of the whole plugin. Anything the build doesn't recognize is listed under "Not analyzed", and the panel then says it is incomplete. It always says that it is not a security review.
- The text of the README, `SKILL.md` or agent.

### What's new

A release is a version in `plugin.json` that appeared on `main`. Only the first parent of each commit counts, so versions that existed only inside a pull request or on `next` are left out. The date is that of the merge, because that is when users get the version. Notes come from the section of `CHANGELOG.md` with the same version.

This needs the full git history, so the build stops in a shallow clone.

## Search index

`search.json` holds `id`, `type`, `name`, `description` and `text` of each plugin, skill, agent and doc.

- `text` is the README, `SKILL.md` or agent text. A skill includes the text files beside it. A plugin includes its keywords, hooks, MCP configuration and scripts. Supporting files over 50,000 characters are left out.
- Docs are the root `README.md`, `CONTRIBUTING.md` and `docs/*.md`. Their cards link to GitHub.

Search runs in the browser with MiniSearch:

- Common words and type words are ignored. If nothing is left, all cards are shown.
- Word endings are reduced, words of 3 or more letters match by prefix, and words of 5 or more letters tolerate a typo.
- Name counts most, then description, then text. Docs count half. Results under 10% of the best score are dropped.
- Without results, the page links to a prefilled GitHub issue and says that it is public.

`site/test/search.test.mjs` has the queries that must keep working.

## Quality requirements

- **Untrusted content:** plugin text comes from pull requests. HTML inside Markdown is shown as text, images become links, and unsafe link types are dropped. All other text is escaped. A Content Security Policy allows only the site's own scripts and styles.
- **Privacy:** no cookies, analytics or requests to other sites.
- **Accessibility:** WCAG 2.2 AA.
- **Display:** from 320 px wide; light and dark themes follow the system.
- **Size:** the files of the home page stay under 300,000 bytes compressed. The build fails above that.

## Build and publishing

```bash
cd site && npm ci && npm test && npm run build
```

Set `BASE=/` to open `site/dist` from the root of a local web server.

The build stops with the file and reason when a manifest or frontmatter is invalid, a description is missing, a dependency is neither in the catalog nor marked as removed, or a symlink leaves the repository. `.github/workflows/site.yml` tests and builds every pull request, and publishes after a push to `main`.
