const encoder = new TextEncoder();
const normalizeLanguage = (language) =>
  language === 'xml' ? 'xml' : language === 'json' ? 'json' : 'text';

export function lineAt(starts, offset) {
  let lo = 0,
    hi = starts.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// Read XML markup without mistaking quoted >, comments or CDATA for element boundaries.
function xmlChunks(text) {
  const chunks = [];
  for (let start = text.indexOf('<'); start !== -1;) {
    let end,
      type = 'tag';
    if (text.startsWith('<!--', start)) {
      end = text.indexOf('-->', start + 4) + 3;
      type = 'comment';
    } else if (text.startsWith('<![CDATA[', start)) {
      end = text.indexOf(']]>', start + 9) + 3;
      type = 'string';
    } else if (text.startsWith('<?', start)) {
      end = text.indexOf('?>', start + 2) + 2;
      type = 'comment';
    } else {
      let quote = null,
        brackets = 0,
        index = start + 1;
      for (; index < text.length; index++) {
        const char = text[index];
        if (quote) {
          if (char === quote) quote = null;
          continue;
        }
        if (char === '"' || char === "'") {
          quote = char;
          continue;
        }
        if (char === '[') brackets++;
        if (char === ']') brackets--;
        if (char === '>' && brackets === 0) break;
      }
      end = index + 1;
      if (text.startsWith('<!', start)) type = 'comment';
    }
    if (end <= start || end > text.length) break;
    chunks.push({ start, end, type, text: text.slice(start, end) });
    start = text.indexOf('<', end);
  }
  return chunks;
}

function syntaxTokens(text, language, chunks) {
  if (language === 'json') {
    const pattern =
      /"(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b/g;
    return [...text.matchAll(pattern)].map((match) => ({
      start: match.index,
      end: match.index + match[0].length,
      type:
        match[0][0] === '"'
          ? /^\s*:/.test(text.slice(match.index + match[0].length))
            ? 'key'
            : 'string'
          : /^-?\d/.test(match[0])
            ? 'number'
            : 'literal'
    }));
  }
  if (language !== 'xml') return [];
  return chunks.flatMap((chunk) => {
    if (chunk.type !== 'tag') return [chunk];
    const result = [],
      attributes = /"[^"]*"|'[^']*'|[^\s=<>/!?]+(?=\s*=)/g;
    let cursor = chunk.start;
    for (const match of chunk.text.matchAll(attributes)) {
      const start = chunk.start + match.index,
        end = start + match[0].length;
      if (start > cursor) result.push({ start: cursor, end: start, type: 'tag' });
      result.push({ start, end, type: /^["']/.test(match[0]) ? 'string' : 'key' });
      cursor = end;
    }
    if (cursor < chunk.end) result.push({ start: cursor, end: chunk.end, type: 'tag' });
    return result;
  });
}

function tokensByLine(lines, starts, tokens) {
  let tokenIndex = 0;
  return lines.map((line, index) => {
    const start = starts[index],
      end = start + line.length,
      result = [];
    let cursor = start;
    while (tokenIndex < tokens.length && tokens[tokenIndex].end <= start) tokenIndex++;
    let current = tokenIndex;
    while (current < tokens.length && tokens[current].start < end) {
      const token = tokens[current],
        from = Math.max(start, token.start),
        to = Math.min(end, token.end);
      if (from > cursor)
        result.push({
          start: cursor,
          text: line.slice(cursor - start, from - start),
          type: 'plain'
        });
      if (to > from)
        result.push({ start: from, text: line.slice(from - start, to - start), type: token.type });
      cursor = to;
      current++;
    }
    if (cursor < end)
      result.push({ start: cursor, text: line.slice(cursor - start), type: 'plain' });
    return result;
  });
}

export function createPayloadModel(value, language = 'text') {
  const text = String(value ?? ''),
    lines = text.split('\n'),
    starts = [];
  let offset = 0;
  for (const line of lines) {
    starts.push(offset);
    offset += line.length + 1;
  }
  const normalized = normalizeLanguage(language),
    ranges = [],
    chunks = normalized === 'xml' ? xmlChunks(text) : [];
  let error = null;
  const addRange = (startOffset, endOffset, kind) => {
    const start = lineAt(starts, startOffset),
      end = lineAt(starts, endOffset);
    if (end > start) ranges.push({ id: `${startOffset}:${endOffset}`, start, end, kind });
  };
  if (normalized === 'json') {
    try {
      JSON.parse(text);
      const stack = [];
      let quoted = false,
        escaped = false;
      for (let index = 0; index < text.length; index++) {
        const char = text[index];
        if (quoted) {
          if (escaped) escaped = false;
          else if (char === '\\') escaped = true;
          else if (char === '"') quoted = false;
          continue;
        }
        if (char === '"') quoted = true;
        else if (char === '{' || char === '[')
          stack.push({ offset: index, kind: char === '{' ? 'object' : 'array' });
        else if (char === '}' || char === ']') {
          const open = stack.pop();
          addRange(open.offset, index, open.kind);
        }
      }
    } catch {
      error = 'Invalid JSON. Original text is preserved; structural folding is unavailable.';
    }
  } else if (normalized === 'xml') {
    if (typeof DOMParser === 'undefined') error = 'XML validation requires a browser.';
    else {
      const document = new DOMParser().parseFromString(text, 'application/xml');
      const errors = document.getElementsByTagNameNS(
        'http://www.mozilla.org/newlayout/xml/parsererror.xml',
        'parsererror'
      );
      // Firefox/jsdom and Chromium expose parser errors in different namespaces.
      const chromiumErrors = document.getElementsByTagNameNS(
        'http://www.w3.org/1999/xhtml',
        'parsererror'
      );
      if (errors.length || chromiumErrors.length)
        error = 'Invalid XML. Original text is preserved; structural folding is unavailable.';
      else {
        const stack = [];
        for (const chunk of chunks) {
          if (chunk.type !== 'tag') continue;
          const match = chunk.text.match(/^<\s*(\/?)\s*([^\s/>]+)/);
          if (!match) continue;
          if (match[1]) {
            const open = stack.pop();
            if (open) addRange(open.offset, chunk.start, open.kind);
          } else if (!/\/\s*>$/.test(chunk.text))
            stack.push({ offset: chunk.start, kind: match[2] });
        }
      }
    }
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const byteLength = encoder.encode(text).length,
    syntaxPaused = byteLength > 262144;
  return {
    text,
    lines,
    starts,
    language: normalized,
    ranges,
    error,
    byteLength,
    syntaxPaused,
    tokens: tokensByLine(lines, starts, syntaxPaused ? [] : syntaxTokens(text, normalized, chunks))
  };
}

export function findPayloadMatches(model, query, caseSensitive = false) {
  if (!query) return [];
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return [...model.text.matchAll(new RegExp(escaped, caseSensitive ? 'gu' : 'giu'))].map(
    (match) => ({
      start: match.index,
      end: match.index + match[0].length,
      line: lineAt(model.starts, match.index)
    })
  );
}

export function visiblePayloadLines(model, collapsed) {
  const rangeAt = new Map();
  for (const range of model.ranges) if (!rangeAt.has(range.start)) rangeAt.set(range.start, range);
  const result = [];
  for (let index = 0; index < model.lines.length; index++) {
    const range = rangeAt.get(index),
      folded = range && collapsed.has(range.id);
    result.push({
      index,
      text: model.lines[index],
      range,
      folded,
      hiddenLines: folded ? range.end - range.start : 0
    });
    if (folded) index = range.end;
  }
  return result;
}
