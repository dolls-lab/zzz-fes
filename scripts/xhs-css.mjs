// Local declaration fallbacks for the upload build; the browser stylesheet stays intact.
function splitOutside(text, separator) {
  const parts = []; let start = 0, depth = 0, quote = '';
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quote) { if (char === quote && text[index - 1] !== '\\') quote = ''; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '(' || char === '[') depth += 1;
    if (char === ')' || char === ']') depth -= 1;
    if (depth === 0 && separator.test(char)) {
      if (text.slice(start, index).trim()) parts.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  if (text.slice(start).trim()) parts.push(text.slice(start).trim());
  return parts;
}

function fourSides(value) {
  const values = splitOutside(value, /\s/);
  return [values[0], values[1] || values[0], values[2] || values[0], values[3] || values[1] || values[0]];
}

function declarations(body) {
  return splitOutside(body, /;/).map(declaration => {
    const colon = declaration.indexOf(':');
    if (colon < 0) return declaration;
    const property = declaration.slice(0, colon).trim();
    const raw = declaration.slice(colon + 1).trim();
    const important = /\s*!important$/i.test(raw) ? '!important' : '';
    const value = raw.replace(/\s*!important$/i, '').trim();
    const result = [];
    let finalValue = raw;
    const add = (name, val) => result.push(`${name}:${val}${important}`);
    if (/#(?:[0-9a-f]{8}|[0-9a-f]{4})\b/i.test(value)) {
      const rgba = value.replace(/#([0-9a-f]{8}|[0-9a-f]{4})\b/gi, (_, hex) => {
        const full = hex.length === 4 ? [...hex].map(char => char + char).join('') : hex;
        return `rgba(${parseInt(full.slice(0, 2), 16)},${parseInt(full.slice(2, 4), 16)},${parseInt(full.slice(4, 6), 16)},${Number((parseInt(full.slice(6, 8), 16) / 255).toFixed(4))})`;
      });
      // Custom properties accept arbitrary tokens, so an unsupported color in a
      // later variable declaration would invalidate its consumer at computed time.
      if (property.startsWith('--')) finalValue = rgba + important;
      else add(property, rgba);
    }
    if (/(?:dvh|svh|lvh)\b/.test(value)) add(property, value.replace(/(?:dvh|svh|lvh)\b/g, 'vh'));
    if (property === 'inset') fourSides(value).forEach((val, index) => add(['top', 'right', 'bottom', 'left'][index], val));
    if (property === 'gap') {
      const [row, column = row] = splitOutside(value, /\s/);
      add('grid-gap', value);
      add('--fes-gap-row', row); add('--fes-gap-column', column); add('--fes-gap-managed', '1');
    }
    if (property === 'row-gap' || property === 'column-gap') {
      add(`grid-${property}`, value); add(`--fes-gap-${property.split('-')[0]}`, value); add('--fes-gap-managed', '1');
    }
    if (property === 'appearance' || property === 'user-select' || property === 'backdrop-filter') add(`-webkit-${property}`, value);
    if (property === 'overflow' && value === 'clip') add(property, 'hidden');
    if (property === 'overflow-wrap' && value === 'anywhere') add(property, 'break-word');
    // Resolved computed margins can turn auto into pixels; retain authored auto separately.
    if (property === 'margin') fourSides(value).forEach((val, index) => add(`--fes-margin-${['top', 'right', 'bottom', 'left'][index]}-auto`, val === 'auto' ? '1' : '0'));
    if (/^margin-(top|right|bottom|left)$/.test(property)) add(`--fes-${property}-auto`, value === 'auto' ? '1' : '0');
    result.push(`${property}:${finalValue}`);
    return result.join(';');
  }).join(';');
}

function transformRules(source) {
  let output = '', start = 0, index = 0;
  while (index < source.length) {
    if (source[index] === '/' && source[index + 1] === '*') { index = source.indexOf('*/', index + 2) + 2; if (index < 2) throw new Error('Unclosed CSS comment'); continue; }
    if (source[index] !== '{') { index += 1; continue; }
    const heading = source.slice(start, index);
    let cursor = index + 1, depth = 1, quote = '';
    for (; cursor < source.length && depth; cursor += 1) {
      const char = source[cursor];
      if (quote) { if (char === quote && source[cursor - 1] !== '\\') quote = ''; continue; }
      if (char === '"' || char === "'") { quote = char; continue; }
      if (char === '/' && source[cursor + 1] === '*') { cursor = source.indexOf('*/', cursor + 2) + 1; if (cursor < 1) throw new Error('Unclosed CSS comment'); continue; }
      if (char === '{') depth += 1;
      if (char === '}') depth -= 1;
    }
    if (depth) throw new Error('Unclosed CSS rule');
    const body = source.slice(index + 1, cursor - 1);
    const isContainer = /^\s*(?:\/\*[\s\S]*?\*\/\s*)*@(?:media|supports|keyframes|-webkit-keyframes)\b/.test(heading);
    const transformed = isContainer ? transformRules(body) : declarations(body);
    if (!isContainer && heading.includes(':focus-visible')) output += `${heading.replace(/:focus-visible/g, ':focus')}{${transformed}}`;
    output += `${heading}{${transformed}}`;
    start = cursor; index = cursor;
  }
  return output + source.slice(start);
}

export function compatibleCss(source) {
  const resets = ['--fes-gap-row:0px', '--fes-gap-column:0px', ...['top', 'right', 'bottom', 'left'].map(side => `--fes-margin-${side}-auto:0`)];
  return `/* Chrome 61 declaration fallbacks; flex gap is measured once by xhs-flex-gap.js. */\n*{${resets.join(';')}}\n${transformRules(source)}`;
}
