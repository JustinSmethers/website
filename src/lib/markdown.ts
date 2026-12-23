import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import { highlightPython } from './python';

const md = new MarkdownIt({ html: true, xhtmlOut: true })
  .disable('strikethrough')
  .use(footnote);

// Preserve the literal destinations in the original HTML. markdown-it still
// applies its protocol validation and HTML-escapes rendered attributes.
md.normalizeLink = url => url;

md.renderer.rules.fence = md.renderer.rules.code_block = (tokens, index) => {
  const { content, info } = tokens[index];
  const code = content.replace(/^[ \t]+$/gm, '');
  const highlighted = /^(python|py)\b/i.test(info.trim())
    ? highlightPython(code)
    : md.utils.escapeHtml(code);
  return '<div class="codehilite"><pre><span></span><code>' + highlighted + '</code></pre></div>\n';
};

function prepare(body: string, assetBase: string) {
  // One published X destination contains literal Markdown image syntax.
  // Python-Markdown accepted the space and expanded the inner image path.
  const source = body.replace(
    /\]\((https?:\/\/[^\s()]*!\[[^\]\n]*\]\()([^)\n]+)(\)[^\s()]+)\)/g,
    (_, start, image, end) => '](<' + start + assetBase + image + end + '>)',
  );

  // Python-Markdown requires four spaces for a nested list and a blank
  // line before a list following prose. Only touch actual list markers.
  const lines = source.split('\n');
  let inParagraph = false;
  let literal = false;
  for (const token of md.parse(source, {})) {
    if (token.type === 'bullet_list_open' && token.level === 0) {
      const start = token.map![0];
      literal = inParagraph && start > 0 && !!lines[start - 1].trim();
    }
    if (token.type === 'list_item_open' && token.markup !== '.' && token.markup !== ')') {
      const line = token.map![0];
      lines[line] = lines[line].replace(/^ {0,3}([-*+] )/, literal ? '\\$1' : '$1');
    }
    if (token.level === 0) inParagraph = token.type === 'paragraph_close';
  }
  return lines.join('\n');
}

function headingId(text: string, used: Set<string>) {
  const base = text.normalize('NFKD').replace(/[^\x00-\x7F]/g, '')
    .toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/[-\s]+/g, '-');
  let id = base;
  for (let n = 1; !id || used.has(id); n++) id = base + '_' + n;
  used.add(id);
  return id;
}

export function renderPost(body: string, title: string, assetBase: string) {
  const env = {};
  const tokens = md.parse(prepare(body, assetBase), env);
  const used = new Set<string>();
  let titleId = 'post-title';
  let start = 0;
  const comparable = (value: string) => value.toLowerCase().replace(/^the /, '');
  const shortTitle = title.replace(/ \(chapters? [0-9-]+\)$/i, '');

  tokens.forEach((token, i) => {
    for (const child of token.children ?? []) {
      if (child.type !== 'image') continue;
      const src = child.attrGet('src');
      if (typeof src === 'string' && src && !/^(?:[a-z][\w+.-]*:|\/|#)/i.test(src)) child.attrSet('src', assetBase + src);
    }

    if (token.type !== 'heading_open') return;
    const children = tokens[i + 1].children ?? [];
    const text = children.map(t => t.content).join('');
    const id = headingId(text, used);
    token.attrSet('id', id);
    if (i === 0 && token.tag === 'h1' && children.every(t => t.type === 'text')
        && comparable(text) === comparable(shortTitle)) {
      titleId = id;
      start = 3; // Skip the repeated heading's opening, inline and closing tokens.
    }
  });

  return { html: md.renderer.render(tokens.slice(start), md.options, env).trim(), titleId };
}
