import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import HtmlReportTile, { reportDocument } from '../../src/components/dashboards/builder/HtmlReportTile.jsx';

describe('HTML report tile', () => {
  it('preserves static formatting while removing active content and resource elements', () => {
    const doc = reportDocument(
      '<style>p{color:blue}</style><p style="font-weight:bold" onclick="alert(1)">Report</p>' +
      '<script>alert(2)</script><img src="https://example.com/pixel">' +
      '<a href="https://example.com">Link</a><iframe src="https://example.com"></iframe>'
    );
    expect(doc).toContain('font-weight:bold');
    expect(doc).toContain('p{color:blue}');
    expect(doc).toContain("default-src 'none'");
    expect(doc).not.toContain('onclick');
    expect(doc).not.toContain('<script');
    expect(doc).not.toContain('<img');
    expect(doc).not.toContain('<iframe');
    expect(doc).not.toContain('href=');
  });

  it('renders in a sandbox without script or same-origin permissions', () => {
    render(<HtmlReportTile tile={{ title: 'Usage report', html: '<p>Hello</p>' }} />);
    const frame = screen.getByTitle('Usage report');
    expect(frame).toHaveAttribute('sandbox', '');
    expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(frame.getAttribute('srcdoc')).toContain('<p>Hello</p>');
  });
});
