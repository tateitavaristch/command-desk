import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alimentarAcoes, alimentarPolites, atrasada, limparLink, limparTarefa, mover, normalizarOrdemMenu, ordenarAcoes } from '../src/core.js';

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

test('ordem do menu: só abas conhecidas, sem repetir, aba nova entra no fim', () => {
  assert.deepEqual(normalizarOrdemMenu(['polites', 'diario', 'polites', 'desconhecida']),
    ['polites', 'diario', 'hub', 'lab', 'assistente', 'code']);
  assert.deepEqual(normalizarOrdemMenu(null), ['diario', 'hub', 'lab', 'assistente', 'code', 'polites']);
});

test('Polites: abertura e fechamento do mesmo dia se completam, últimos 7 pregões', () => {
  const abertura = { data: '2026-01-05', abertura: { resumo: 'Abertura de exemplo', numeros: [{ rotulo: 'Índice futuro', valor: '+0,10%' }] } };
  const fechamento = { data: '2026-01-05', fechamento: { resumo: 'Fechamento de exemplo', numeros: [] } };
  let r = alimentarPolites([], [abertura]);
  r = alimentarPolites(r.dias, [fechamento]);
  assert.equal(r.dias.length, 1);
  assert.equal(r.dias[0].abertura.resumo, 'Abertura de exemplo');
  assert.equal(r.dias[0].fechamento.resumo, 'Fechamento de exemplo');
  const muitos = Array.from({ length: 10 }, (_, i) => ({
    data: `2026-01-${String(i + 1).padStart(2, '0')}`,
    fechamento: { resumo: `Dia ${i + 1}`, numeros: [] },
  }));
  const limitado = alimentarPolites([], muitos);
  assert.equal(limitado.dias.length, 7);
  assert.equal(limitado.dias[0].data, '2026-01-10');
  assert.equal(alimentarPolites([], [{ data: 'inválida', abertura: { resumo: 'x' } }]).dias.length, 0);
});
