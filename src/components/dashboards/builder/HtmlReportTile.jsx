import React, { useMemo } from 'react';

const elements = new Set([
  'article',
  'section',
  'header',
  'footer',
  'main',
  'div',
  'span',
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'small',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'pre',
  'code',
  'blockquote',
  'hr',
  'br',
  'style'
]);
const attributes = new Set([
  'style',
  'class',
  'title',
  'colspan',
  'rowspan',
  'scope',
  'aria-label'
]);

// Template contents stay inert while the report is filtered. Only these elements and
// attributes are copied into the isolated document.
export function reportDocument(html) {
  if (typeof document === 'undefined') return '';
  const input = document.createElement('template');
  const output = document.createElement('template');
  input.innerHTML = html || '';
  function copy(node, parent) {
    if (node.nodeType === 3) {
      parent.append(document.createTextNode(node.textContent || ''));
      return;
    }
    if (node.nodeType !== 1 || node.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
    const tag = node.localName;
    if (['script', 'iframe', 'object', 'embed', 'template', 'noscript'].includes(tag)) return;
    if (!elements.has(tag)) {
      for (const child of node.childNodes) copy(child, parent);
      return;
    }
    const element = document.createElement(tag);
    for (const attr of node.attributes) {
      if (attributes.has(attr.name)) element.setAttribute(attr.name, attr.value);
    }
    if (tag === 'style') {
      element.textContent = (node.textContent || '').replaceAll('<', '\\3c ');
    } else {
      for (const child of node.childNodes) copy(child, element);
    }
    parent.append(element);
  }
  for (const child of input.content.childNodes) copy(child, output.content);
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>body{margin:0;padding:12px;font:14px/1.5 system-ui,sans-serif;color:#202936;overflow-wrap:anywhere}table{border-collapse:collapse;max-width:100%}</style>
</head><body>${output.innerHTML}</body></html>`;
}

export default function HtmlReportTile({ tile, compact = false }) {
  const srcDoc = useMemo(() => reportDocument(tile.html), [tile.html]);
  return (
    <iframe
      title={tile.title || 'HTML report'}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={srcDoc}
      className={compact ? 'dashboard-html-report is-compact' : 'dashboard-html-report'}
    />
  );
}
