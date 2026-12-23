// The published examples use Python, including multiline f-strings. Keep
// the existing Pygments palette and leave unrecognized text escaped.
function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function span(kind: string, value: string) {
  return '<span class="' + kind + '">' + escape(value) + '</span>';
}

function stringLiteral(value: string) {
  const kind = value.includes('"') && !/^f?'/i.test(value) ? 's2' : 's1';
  if (!/^f/i.test(value)) return span(kind, value);
  const pieces = value.slice(1).split(/(\{\{|\}\}|\{[^{}\n]*\})/);
  return span('sa', value[0]) + pieces.map(piece => {
    if (piece === '{{' || piece === '}}') return span('se', piece);
    if (piece.startsWith('{') && piece.endsWith('}')) {
      return span('si', '{') + highlightPython(piece.slice(1, -1), true) + span('si', '}');
    }
    return piece.split('\n').map(line => line ? span(kind, line) : '').join('\n');
  }).join('');
}

const pythonToken = /#[^\n]*|[fF]?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|[A-Za-z_]\w*|\d+(?:\.\d+)?|[()[\]{},:;]+|[^\S\n]+|[\s\S]/g;

export function highlightPython(code: string, interpolation = false): string {
  let importing = false;
  let previous = '';
  return code.replace(pythonToken, token => {
    if (token === '\n') importing = false;
    if (token.trim() === '') return interpolation ? span('w', token) : token;
    const before = previous;
    previous = token;
    if (token.startsWith('#')) return span('c1', token);
    if (/^f?['"]/i.test(token)) return stringLiteral(token);
    if (token === 'import' || token === 'from') {
      importing = true;
      return span('kn', token);
    }
    if (/^(True|False|None)$/.test(token)) return span('kc', token);
    if (/^(and|or|not|is|in)$/.test(token)) return span('ow', token);
    if (/^(assert|as|async|await|break|class|continue|def|del|elif|else|except|finally|for|global|if|lambda|nonlocal|pass|raise|return|try|while|with|yield)$/.test(token)) return span('k', token);
    if (/^[a-z_]/i.test(token)) {
      if (importing) return span('nn', token);
      if (before === 'def') return span('nf', token);
      if (before === 'class') return span('nc', token);
      return span(token === 'print' ? 'nb' : 'n', token);
    }
    if (/^\d/.test(token)) return span(token.includes('.') ? 'mf' : 'mi', token);
    return span('()[]{},:;'.includes(token[0]) ? 'p' : 'o', token);
  });
}
