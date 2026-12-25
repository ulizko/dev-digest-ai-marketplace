import path from 'node:path';
import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false });

markdown.renderer.rules.image = (tokens, index, options, env) => {
  const escape = markdown.utils.escapeHtml;
  const source = resolveLink(tokens[index].attrGet('src'), env);
  return `<a href="${escape(source)}" rel="nofollow noopener">${escape(tokens[index].content || source)}</a>`;
};

markdown.renderer.rules.link_open = (tokens, index, options, env, self) => {
  tokens[index].attrSet('href', resolveLink(tokens[index].attrGet('href'), env));
  tokens[index].attrSet('rel', 'nofollow noopener');
  return self.renderToken(tokens, index, options);
};

for (const rule of ['heading_open', 'heading_close']) {
  markdown.renderer.rules[rule] = (tokens, index, options, env, self) => {
    tokens[index].tag = `h${Math.min(6, Number(tokens[index].tag[1]) + 2)}`;
    return self.renderToken(tokens, index, options);
  };
}

export const sourceUrl = ({ repo, commit }, file) => `https://github.com/${repo}/blob/${commit}/${file.split('/').map(encodeURIComponent).join('/')}`;

export const renderMarkdown = (source, context) => markdown.render(source, context);

function resolveLink(link, context) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(link)) return link;
  const [, file, fragment] = link.match(/^([^#]*)(#.*)?$/s);
  const from = file.startsWith('/') ? '/' : path.posix.join('/', path.posix.dirname(context.path));
  const target = file ? path.posix.resolve(from, decode(file)).slice(1) : context.path;
  return sourceUrl(context, target) + (fragment ?? '');
}

function decode(file) {
  try {
    return decodeURIComponent(file);
  } catch {
    return file;
  }
}
