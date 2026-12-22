import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const plugins = [remarkGfm];
const components = {
  img: ({ alt }) => <span>{alt ? `[Image: ${alt}]` : '[Image]'}</span>,
  a: ({ href, children }) => {
    if (!href || !/^(https?:|mailto:|#)/i.test(href)) return <span>{children}</span>;
    return href.startsWith('#') ? (
      <a href={href}>{children}</a>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  },
  table: ({ children }) => (
    <div className="dashboard-markdown-table">
      <table>{children}</table>
    </div>
  )
};

export default function MarkdownReportTile({ tile }) {
  return (
    <article className="dashboard-markdown">
      <ReactMarkdown remarkPlugins={plugins} components={components} skipHtml>
        {tile.markdown || ''}
      </ReactMarkdown>
    </article>
  );
}
