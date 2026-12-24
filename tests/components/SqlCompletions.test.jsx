import { describe, expect, it } from 'vitest';
import { createSqlCompletions } from '../../src/components/analytics/sqlCompletions.js';

const monaco = { languages: { CompletionItemKind: { Struct: 6, Field: 3 } } };

function makeModel(line, column, word = '') {
  return {
    getWordUntilPosition: () => ({ word, startColumn: column - word.length, endColumn: column }),
    getLineContent: () => line
  };
}

describe('SQL schema completions', () => {
  it('suggests MCP and trace fields from discovery with their units', () => {
    const model = makeModel('SELECT ', 8);
    const provider = createSqlCompletions(
      monaco,
      () => model,
      () => [
        { name: 'mcp_method', type: 'string' },
        { name: 'trace_id', type: 'string' },
        { name: 'total_tokens', type: 'number', unit: 'tokens' },
        { name: 'request_size_bytes', type: 'number', unit: 'bytes' }
      ]
    );
    const { suggestions } = provider.provideCompletionItems(model, { lineNumber: 1, column: 8 });
    expect(suggestions.map((item) => item.label)).toEqual([
      'operation_metadata',
      'mcp_method',
      'trace_id',
      'total_tokens',
      'request_size_bytes'
    ]);
    expect(suggestions[3].detail).toBe('number · tokens');
  });

  it('uses the latest discovered fields and scopes suggestions to the editor model', () => {
    const model = makeModel('SELECT ', 8);
    let fields = [];
    const provider = createSqlCompletions(
      monaco,
      () => model,
      () => fields
    );
    expect(
      provider.provideCompletionItems(model, { lineNumber: 1, column: 8 }).suggestions
    ).toEqual([]);
    fields = [{ name: 'custom_field', type: 'number', unit: 'ms' }];
    const { suggestions } = provider.provideCompletionItems(model, { lineNumber: 1, column: 8 });
    expect(suggestions.map((item) => item.label)).toEqual(['operation_metadata', 'custom_field']);
    expect(suggestions[1].detail).toBe('number · ms');
    expect(provider.provideCompletionItems({}, { lineNumber: 1, column: 8 }).suggestions).toEqual(
      []
    );
  });

  it('suggests tables after FROM and columns after a qualifier', () => {
    const table = makeModel('FROM op', 8, 'op');
    const column = makeModel('SELECT o.pa', 12, 'pa');
    let active = table;
    const provider = createSqlCompletions(
      monaco,
      () => active,
      () => [{ name: 'path', type: 'string' }]
    );
    const position = { lineNumber: 1, column: 8 };
    expect(
      provider.provideCompletionItems(table, position).suggestions.map((item) => item.label)
    ).toEqual(['operation_metadata']);
    active = column;
    const { suggestions } = provider.provideCompletionItems(column, { lineNumber: 1, column: 12 });
    expect(suggestions[0]).toMatchObject({
      label: 'path',
      range: { startColumn: 10, endColumn: 12 }
    });
  });
  it('suggests pipeline input aliases and their own columns', () => {
    const table = makeModel('FROM us', 8, 'us');
    const column = makeModel('SELECT usage.re', 16, 're');
    let active = table;
    const provider = createSqlCompletions(
      monaco,
      () => active,
      () => [],
      () => [
        { name: 'usage', stepId: 'usage_step', fields: [{ name: 'requests', type: 'number' }] },
        { name: 'errors', stepId: 'error_step', fields: [{ name: 'failures', type: 'number' }] }
      ]
    );
    expect(
      provider
        .provideCompletionItems(table, { lineNumber: 1, column: 8 })
        .suggestions.map((item) => item.label)
    ).toEqual(['usage', 'errors']);
    active = column;
    expect(
      provider
        .provideCompletionItems(column, { lineNumber: 1, column: 16 })
        .suggestions.map((item) => item.label)
    ).toEqual(['requests']);
  });
});
