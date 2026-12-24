// Command Desk — Worker: arquivos estáticos + estado persistente no KV.
//
// Segurança: coloque o Worker atrás de um controle de acesso (ex.:
// Cloudflare Access restrito ao seu e-mail). Opcionalmente defina o
// segredo WRITE_TOKEN para exigir Authorization: Bearer nas escritas.
import { alimentarAcoes, alimentarPolites, dataOk } from './core.js';

const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function lerEstado(env) {
  const v = await env.ESTADO.get('estado');
  try { return v ? JSON.parse(v) : null; } catch { return null; }
}

function autorizado(req, env) {
  if (!env.WRITE_TOKEN) return true;
  return req.headers.get('authorization') === `Bearer ${env.WRITE_TOKEN}`;
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);

    if (u.pathname === '/health') return json({ ok: true, app: 'command-desk', version: '0.2.0' });

    if (u.pathname === '/api/estado') {
      if (!env.ESTADO) return json({ erro: 'KV ESTADO não ligado' }, 503);
      const atual = await lerEstado(env);
      if (req.method === 'GET') return json(atual || { rev: 0, dados: null });
      if (req.method === 'PUT') {
        if (!autorizado(req, env)) return json({ erro: 'não autorizado' }, 401);
        const corpo = await req.text();
        if (corpo.length > 900000) return json({ erro: 'grande demais' }, 413);
        let b; try { b = JSON.parse(corpo); } catch { return json({ erro: 'json inválido' }, 400); }
        if (!b || typeof b !== 'object' || !b.dados || typeof b.dados !== 'object') return json({ erro: 'dados inválidos' }, 400);
        const revAtual = atual && Number.isInteger(atual.rev) ? atual.rev : 0;
        // Janela com revisão velha não apaga edição feita em outra janela.
        if (b.rev !== revAtual) return json({ erro: 'rev desatualizada', rev: revAtual }, 409);
        const novo = { rev: revAtual + 1, atualizado_em: new Date().toISOString(), dados: b.dados };
        await env.ESTADO.put('estado', JSON.stringify(novo));
        return json({ ok: true, rev: novo.rev });
      }
      return json({ erro: 'método' }, 405);
    }

    if (u.pathname === '/api/acoes/alimentar') {
      if (req.method !== 'POST') return json({ erro: 'método' }, 405);
      if (!env.ESTADO) return json({ erro: 'KV ESTADO não ligado' }, 503);
      if (!autorizado(req, env)) return json({ erro: 'não autorizado' }, 401);
      const b = await req.json().catch(() => null);
      if (!b || !dataOk(b.data) || !Array.isArray(b.acoes) || b.acoes.length > 50) return json({ erro: 'alimentar inválido' }, 400);
      const atual = await lerEstado(env);
      const dados = atual && atual.dados ? atual.dados : {};
      const { tarefas, adicionadas } = alimentarAcoes(dados.acoes || [], b.data, b.acoes);
      dados.acoes = tarefas;
      const revAtual = atual && Number.isInteger(atual.rev) ? atual.rev : 0;
      const novo = { rev: revAtual + 1, atualizado_em: new Date().toISOString(), dados };
      await env.ESTADO.put('estado', JSON.stringify(novo));
      return json({ ok: true, adicionadas, rev: novo.rev });
    }

    if (u.pathname === '/api/polites/alimentar') {
      if (req.method !== 'POST') return json({ erro: 'método' }, 405);
      if (!env.ESTADO) return json({ erro: 'KV ESTADO não ligado' }, 503);
      if (!autorizado(req, env)) return json({ erro: 'não autorizado' }, 401);
      const b = await req.json().catch(() => null);
      if (!b || !Array.isArray(b.dias) || b.dias.length > 14) return json({ erro: 'alimentar inválido' }, 400);
      const atual = await lerEstado(env);
      const dados = atual && atual.dados ? atual.dados : {};
      const { dias, atualizados } = alimentarPolites(dados.polites || [], b.dias);
      dados.polites = dias;
      const revAtual = atual && Number.isInteger(atual.rev) ? atual.rev : 0;
      const novo = { rev: revAtual + 1, atualizado_em: new Date().toISOString(), dados };
      await env.ESTADO.put('estado', JSON.stringify(novo));
      return json({ ok: true, atualizados, rev: novo.rev });
    }

    if (env.ASSETS) return env.ASSETS.fetch(req);
    return new Response('Command Desk', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};
