import test from 'node:test';
import assert from 'node:assert/strict';
import { createEventDB, getNamespacedEventDBName } from '../../src/utils/eventDB.js';

test('getNamespacedEventDBName returns legacy default when namespace is empty', () => {
  assert.equal(getNamespacedEventDBName(''), 'InspectrDB');
  assert.equal(getNamespacedEventDBName(null), 'InspectrDB');
});

test('getNamespacedEventDBName creates stable namespaced DB names', () => {
  const dbName = getNamespacedEventDBName('workspace-1/bin-42');
  assert.ok(dbName.startsWith('InspectrDB_'));
  assert.ok(dbName.includes('workspace-1_bin-42'));
});

test('createEventDB uses default and explicit names', () => {
  const defaultDb = createEventDB();
  const explicitDb = createEventDB({ dbName: 'InspectrDB_Custom' });

  assert.equal(defaultDb.db.name, 'InspectrDB');
  assert.equal(explicitDb.db.name, 'InspectrDB_Custom');

  defaultDb.db.close();
  explicitDb.db.close();
});

test('createEventDB derives dbName from namespace when provided', () => {
  const namespaced = createEventDB({ namespace: 'workspaceA/binA' });
  assert.equal(namespaced.db.name, getNamespacedEventDBName('workspaceA/binA'));
  namespaced.db.close();
});

test('history summaries retain MCP protocol separately from SSE transport', () => {
  const database = createEventDB({ dbName: 'InspectrDB_ProtocolContract' });
  const operation = {
    request: { timestamp: '2026-12-01T10:00:00Z', method: 'POST', path: '/mcp/stream' },
    timing: { duration: 198 },
    meta: { protocol: 'mcp' },
    response: { status: 200, headers: [{ name: 'Content-Type', value: 'text/event-stream' }] }
  };
  try {
    assert.equal(database.transformEvent({ id: 'mcp', data: operation }).protocol, 'mcp');
    assert.equal(
      database.transformEvent({ id: 'sse', data: { ...operation, meta: {} } }).protocol,
      'sse'
    );
  } finally {
    database.db.close();
  }
});
