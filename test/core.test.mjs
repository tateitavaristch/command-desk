import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alimentarAcoes, atrasada, limparLink, limparTarefa, mover, ordenarAcoes } from '../src/core.js';

test('ação aberta com prazo vencido está atrasada e continua na lista', () => {
  const t = limparTarefa({ titulo: 'Exemplo', prazo: '2026-01-01' });
  assert.equal(atrasada(t, '2026-01-02'), true);
  assert.equal(atrasada({ ...t, status: 'concluida' }, '2026-01-02'), false);
});

test('alimentação diária não duplica nem apaga aberta antiga', () => {
  const antigas = [limparTarefa({ titulo: 'Pendente antiga', prazo: '2026-01-01', chave: 'a' })];
  const { tarefas, adicionadas } = alimentarAcoes(antigas, '2026-01-02', [
    { titulo: 'Pendente antiga', chave: 'a' },
    { titulo: 'Nova do dia', chave: 'b' },
    { titulo: 'Nova do dia' },
  ]);
  assert.equal(adicionadas, 1);
  assert.equal(tarefas.length, 2);
  assert.equal(tarefas[0].titulo, 'Pendente antiga');
  assert.equal(tarefas[1].origem, 'rotina');
});

test('ordenação: abertas atrasadas primeiro, concluídas por último', () => {
  const lista = [
    limparTarefa({ titulo: 'feita', status: 'concluida' }),
    limparTarefa({ titulo: 'hoje', prazo: '2026-01-02' }),
    limparTarefa({ titulo: 'atrasada', prazo: '2026-01-01' }),
  ];
  assert.deepEqual(ordenarAcoes(lista, '2026-01-02').map((t) => t.titulo), ['atrasada', 'hoje', 'feita']);
});

test('link só aceita http/https e nome', () => {
  assert.ok(limparLink({ nome: 'Exemplo', url: 'https://example.com' }));
  assert.equal(limparLink({ nome: 'Exemplo', url: 'javascript:alert(1)' }), null);
  assert.equal(limparLink({ nome: '', url: 'https://example.com' }), null);
});

test('mover reordena sem perder itens', () => {
  assert.deepEqual(mover(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  assert.deepEqual(mover(['a'], 5, 0), ['a']);
});
