import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import MarkdownReportTile from '../../src/components/dashboards/builder/MarkdownReportTile.jsx';

describe('Markdown report tile', () => {
  it('renders headings, tables, lists and fenced code', () => {
    const markdown = [
      '## API report',
      '',
      '| Endpoint | Errors |',
      '| --- | ---: |',
      '| /orders | 4 |',
      '',
      '- Review timeouts',
      '',
      '```json',
      '{"count":4}',
      '```'
    ].join('\n');
    render(<MarkdownReportTile tile={{ markdown }} />);
    expect(screen.getByRole('heading', { name: 'API report' })).toBeVisible();
    expect(screen.getByRole('table')).toHaveTextContent('/orders');
    expect(screen.getByRole('listitem')).toHaveTextContent('Review timeouts');
    expect(screen.getByText('{"count":4}')).toBeVisible();
  });

  it('omits embedded HTML and remote images and blocks unsafe links', () => {
    const { container } = render(
      <MarkdownReportTile tile={{ markdown: '<script>alert(1)</script>\n\n![chart](https://example.com/image)\n\n[unsafe](javascript:alert%281%29)' }} />
    );
    expect(container.querySelector('script, img, a')).toBeNull();
    expect(screen.getByText('[Image: chart]')).toBeVisible();
  });
});
