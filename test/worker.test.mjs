import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

function ambiente() {
  const kv = new Map();
  return {
    ESTADO: {
      get: async (k) => kv.get(k) ?? null,
      put: async (k, v) => kv.set(k, v),
    },
  };
}
const req = (path, init) => new Request(`https://painel.example${path}`, init);

test('health responde', async () => {
  const r = await worker.fetch(req('/health'), ambiente());
  assert.equal(r.status, 200);
  assert.equal((await r.json()).app, 'command-desk');
});

test('estado grava com revisão e rejeita revisão velha', async () => {
  const env = ambiente();
  const put = (rev) => worker.fetch(req('/api/estado', {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rev, dados: { acoes: [] } }),
  }), env);
  assert.equal((await put(0)).status, 200);
  assert.equal((await put(0)).status, 409);
  const r = await worker.fetch(req('/api/estado'), env);
  assert.equal((await r.json()).rev, 1);
});

test('alimentar adiciona ações do dia sem duplicar', async () => {
  const env = ambiente();
  const alimentar = () => worker.fetch(req('/api/acoes/alimentar', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: '2026-01-02', acoes: [{ titulo: 'Ação de exemplo', chave: 'x' }] }),
  }), env);
  assert.equal((await (await alimentar()).json()).adicionadas, 1);
  assert.equal((await (await alimentar()).json()).adicionadas, 0);
});
