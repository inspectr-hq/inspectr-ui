const tableName = 'operation_metadata';

export function createSqlCompletions(monaco, getModel, getFields, getTables = () => undefined) {
  return {
    triggerCharacters: ['.'],
    provideCompletionItems(model, position) {
      if (model !== getModel()) return { suggestions: [] };

      const tables = getTables();
      const fields = getFields();
      if (!tables && !fields.length) return { suggestions: [] };

      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      const prefix = model.getLineContent(position.lineNumber).slice(0, word.startColumn - 1);
      const qualified = /[\w]+\.$/.test(prefix);
      const tableContext = /\b(?:FROM|JOIN)\s+$/i.test(prefix);
      const suggestions = [];
      if (tables) {
        const qualifier = prefix.match(/([\w]+)\.$/)?.[1];
        if (!qualified && (tableContext || !word.word)) {
          suggestions.push(
            ...tables.map((table) => ({
              label: table.name,
              kind: monaco.languages.CompletionItemKind.Struct,
              insertText: table.name,
              detail: `Step: ${table.stepId}`,
              range
            }))
          );
        }
        if (!tableContext) {
          for (const table of tables) {
            if (qualifier && table.name !== qualifier) continue;
            suggestions.push(
              ...(table.fields || []).map((field) => ({
                label: field.name,
                kind: monaco.languages.CompletionItemKind.Field,
                insertText: field.name,
                detail: [table.name, field.type].filter(Boolean).join(' · '),
                documentation: `${table.name}.${field.name}`,
                range
              }))
            );
          }
        }
        return { suggestions };
      }

      if (!qualified && (tableContext || !word.word)) {
        suggestions.push({
          label: tableName,
          kind: monaco.languages.CompletionItemKind.Struct,
          insertText: tableName,
          detail: 'Read-only table',
          range
        });
      }
      if (!tableContext) {
        suggestions.push(
          ...fields.map((field) => ({
            label: field.name,
            kind: monaco.languages.CompletionItemKind.Field,
            insertText: field.name,
            detail: [field.type, field.unit].filter(Boolean).join(' · '),
            documentation: `${tableName}.${field.name}`,
            range
          }))
        );
      }
      return { suggestions };
    }
  };
}
