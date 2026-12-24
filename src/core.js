// Regras puras do Command Desk — sem DOM, sem rede, testáveis isoladas.

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const dataOk = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''));

export const normalizar = (s) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();

export function urlValida(u) {
  try {
    const url = new URL(String(u || ''));
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export function limparLink(it) {
  if (!it || typeof it !== 'object') return null;
  const nome = String(it.nome || '').trim().slice(0, 120);
  const url = urlValida(it.url);
  if (!nome || !url) return null;
  return { id: String(it.id || uid()).slice(0, 60), nome, url };
}

export function limparTarefa(t) {
  if (!t || typeof t !== 'object') return null;
  const titulo = String(t.titulo || '').trim().slice(0, 300);
  if (!titulo) return null;
  return {
    id: String(t.id || uid()).slice(0, 80),
    titulo,
    origem: t.origem === 'rotina' ? 'rotina' : 'manual',
    criada_em: dataOk(t.criada_em) ? t.criada_em : '',
    prazo: dataOk(t.prazo) ? t.prazo : '',
    prioridade: ['alta', 'normal', 'baixa'].includes(t.prioridade) ? t.prioridade : 'normal',
    status: t.status === 'concluida' ? 'concluida' : 'aberta',
    concluida_em: dataOk(t.concluida_em) ? t.concluida_em : null,
    chave: String(t.chave || '').slice(0, 120),
  };
}

// Uma ação aberta nunca some sozinha: se o prazo passou, ela rola para o
// dia seguinte marcada como atrasada, até ser concluída ou excluída.
export function atrasada(tarefa, hoje) {
  return tarefa.status === 'aberta' && dataOk(tarefa.prazo) && tarefa.prazo < hoje;
}

export function ordenarAcoes(tarefas, hoje) {
  const peso = { alta: 0, normal: 1, baixa: 2 };
  return [...tarefas].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'aberta' ? -1 : 1;
    const aa = atrasada(a, hoje) ? 0 : 1;
    const bb = atrasada(b, hoje) ? 0 : 1;
    if (aa !== bb) return aa - bb;
    if (peso[a.prioridade] !== peso[b.prioridade]) return peso[a.prioridade] - peso[b.prioridade];
    return String(a.prazo || '9999').localeCompare(String(b.prazo || '9999'));
  });
}

// Mescla da rotina diária: adiciona as ações do dia sem duplicar (por chave
// ou título normalizado) e sem apagar nada — aberta antiga continua aberta.
export function alimentarAcoes(tarefas, data, acoes) {
  const lista = Array.isArray(tarefas) ? tarefas.map(limparTarefa).filter(Boolean) : [];
  const chaves = new Set(lista.map((t) => t.chave).filter(Boolean));
  const titulos = new Set(lista.map((t) => normalizar(t.titulo)));
  let adicionadas = 0;
  for (const a of Array.isArray(acoes) ? acoes : []) {
    const titulo = String((a && a.titulo) || '').trim().slice(0, 300);
    if (!titulo) continue;
    const chave = String((a && a.chave) || '').slice(0, 120);
    if ((chave && chaves.has(chave)) || titulos.has(normalizar(titulo))) continue;
    lista.push(limparTarefa({
      titulo, chave, origem: 'rotina', criada_em: data,
      prazo: dataOk(a.prazo) ? a.prazo : data, prioridade: a.prioridade,
    }));
    if (chave) chaves.add(chave);
    titulos.add(normalizar(titulo));
    adicionadas++;
  }
  return { tarefas: lista, adicionadas };
}

// Reordenação por arrastar: move o item de `de` para `para`, sem perder nada.
export function mover(lista, de, para) {
  const copia = [...lista];
  if (de < 0 || de >= copia.length || para < 0 || para >= copia.length) return copia;
  const [item] = copia.splice(de, 1);
  copia.splice(para, 0, item);
  return copia;
}

// ---------- menu de abas reordenável ----------
export const ABAS = ['diario', 'hub', 'lab', 'assistente', 'code', 'polites'];

// Normaliza a ordem salva do menu: só abas conhecidas, sem repetição, e
// abas novas entram no fim — ordem antiga nunca esconde aba nova.
export function normalizarOrdemMenu(ordem) {
  const vistas = [];
  for (const aba of Array.isArray(ordem) ? ordem : []) {
    if (ABAS.includes(aba) && !vistas.includes(aba)) vistas.push(aba);
  }
  for (const aba of ABAS) if (!vistas.includes(aba)) vistas.push(aba);
  return vistas;
}

// ---------- polites: aberturas e fechamentos por dia de pregão ----------
const textoCurto = (v, max) => String(v ?? '').trim().slice(0, max);

export function limparBlocoPolites(b) {
  if (!b || typeof b !== 'object') return null;
  const resumo = textoCurto(b.resumo, 2000);
  const numeros = (Array.isArray(b.numeros) ? b.numeros : [])
    .map((n) => ({ rotulo: textoCurto(n && n.rotulo, 80), valor: textoCurto(n && n.valor, 80) }))
    .filter((n) => n.rotulo && n.valor)
    .slice(0, 12);
  if (!resumo && !numeros.length) return null;
  return { resumo, numeros };
}

export function limparDiaPolites(d) {
  if (!d || typeof d !== 'object' || !dataOk(d.data)) return null;
  const abertura = limparBlocoPolites(d.abertura);
  const fechamento = limparBlocoPolites(d.fechamento);
  if (!abertura && !fechamento) return null;
  return { data: d.data, abertura, fechamento };
}

// Mescla da rotina de polites: abertura e fechamento do mesmo dia se
// completam sem apagar o bloco que já existe; mantém os últimos 7 dias
// de pregão, mais recente primeiro. Dia sem pregão simplesmente não entra.
export function alimentarPolites(dias, novos, limite = 7) {
  const porData = new Map();
  for (const d of Array.isArray(dias) ? dias : []) {
    const limpo = limparDiaPolites(d);
    if (limpo) porData.set(limpo.data, limpo);
  }
  let atualizados = 0;
  for (const n of Array.isArray(novos) ? novos : []) {
    const limpo = limparDiaPolites(n);
    if (!limpo) continue;
    const atual = porData.get(limpo.data) || { data: limpo.data, abertura: null, fechamento: null };
    if (limpo.abertura) atual.abertura = limpo.abertura;
    if (limpo.fechamento) atual.fechamento = limpo.fechamento;
    porData.set(limpo.data, atual);
    atualizados++;
  }
  const ordenados = [...porData.values()].sort((a, b) => b.data.localeCompare(a.data)).slice(0, limite);
  return { dias: ordenados, atualizados };
}
