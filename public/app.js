// Command Desk — interface. Estado em localStorage, sincronizável com o
// Worker (/api/estado) quando publicado. Dados iniciais são sintéticos.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const hojeISO = () => new Date().toLocaleDateString('en-CA');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SEMENTE = {
  hoje: {
    data: hojeISO(), atualizado: '',
    agenda: ['09:00 — Reunião de exemplo', '14:00 — Bloco de foco'],
    prioridades: ['Terminar o relatório de exemplo', 'Revisar a lista da semana'],
    pendencias: ['Responder à mensagem de exemplo'],
    observacoes: '',
  },
  acoes: [
    { id: uid(), titulo: 'Ação de exemplo para hoje', origem: 'manual', criada_em: hojeISO(), prazo: hojeISO(), prioridade: 'normal', status: 'aberta', concluida_em: null, chave: '' },
  ],
  decisoes: [],
  diario: { pratica: '', hipoteses: '', conhecimento: '' },
  grade: [
    { id: uid(), hora: '07:00', seg: 'Acordar', ter: 'Acordar', qua: 'Acordar', qui: 'Acordar', sex: 'Acordar', sab: 'Livre', dom: 'Livre' },
    { id: uid(), hora: '09:00', seg: 'Trabalho', ter: 'Trabalho', qua: 'Trabalho', qui: 'Trabalho', sex: 'Trabalho', sab: 'Família', dom: 'Revisão da semana' },
    { id: uid(), hora: '19:00', seg: 'Estudo', ter: 'Exercício', qua: 'Estudo', qui: 'Exercício', sex: 'Livre', sab: 'Livre', dom: 'Planejar a semana' },
  ],
  divergencias: ['Exemplo: acordar às 6h ou às 7h? — decisão: '],
  acesso: [
    { id: uid(), nome: 'E-mail', url: 'https://example.com/email' },
    { id: uid(), nome: 'Calendário', url: 'https://example.com/calendario' },
    { id: uid(), nome: 'Arquivos', url: 'https://example.com/arquivos' },
  ],
  hub: [
    { id: 'financas', titulo: '💰 Finanças', cor: '#15803d', links: [{ id: uid(), nome: 'Banco de exemplo', url: 'https://example.com/banco' }] },
    { id: 'projetos', titulo: '🚀 Projetos', cor: '#c2410c', links: [{ id: uid(), nome: 'Repositório de exemplo', url: 'https://example.com/repo' }] },
    { id: 'estudos', titulo: '📚 Estudos', cor: '#0369a1', links: [{ id: uid(), nome: 'Curso de exemplo', url: 'https://example.com/curso' }] },
    { id: 'ferramentas', titulo: '🧰 Ferramentas', cor: '#6d28d9', links: [{ id: uid(), nome: 'Notas de exemplo', url: 'https://example.com/notas' }] },
  ],
  lab: [
    { id: uid(), ativo: 'Ideia de exemplo A', estado: 'BACKLOG', diretriz: 'Reconsiderar depois de validar a demanda.' },
    { id: uid(), ativo: 'Projeto de exemplo B', estado: 'ARCHIVED', diretriz: 'Fora da abordagem ativa; não ocupa planejamento.' },
  ],
  inbox: [],
  recolhidas: {},
  menuOrdem: ['diario', 'hub', 'lab', 'assistente', 'code', 'polites'],
  polites: diasPolitesExemplo(),
};

// Dias de pregão sintéticos de exemplo (valores inventados).
function diasPolitesExemplo() {
  const dias = [];
  const d = new Date();
  while (dias.length < 3) {
    d.setDate(d.getDate() - 1);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const i = dias.length;
    dias.push({
      data: d.toLocaleDateString('en-CA'),
      abertura: {
        resumo: `Abertura de exemplo ${i + 1}: futuros estáveis, agenda econômica leve e câmbio sem estresse.`,
        numeros: [{ rotulo: 'Índice futuro', valor: '+0,10%' }, { rotulo: 'Câmbio', valor: '5,00' }],
      },
      fechamento: {
        resumo: `Fechamento de exemplo ${i + 1}: índice encerrou perto da máxima do dia, volume dentro da média.`,
        numeros: [{ rotulo: 'Índice', valor: '100.000 pts (+0,50%)' }, { rotulo: 'Volume', valor: 'R$ 10,00 bi' }],
      },
    });
  }
  return dias;
}

let rev = 0;
let estado;
try { estado = JSON.parse(localStorage.getItem('command-desk')) || structuredClone(SEMENTE); }
catch { estado = structuredClone(SEMENTE); }
for (const k of Object.keys(SEMENTE)) if (!(k in estado)) estado[k] = structuredClone(SEMENTE[k]);

function salvar() {
  localStorage.setItem('command-desk', JSON.stringify(estado));
  $('#rodape-status').textContent = `Salvo localmente às ${new Date().toLocaleTimeString('pt-BR')}`;
  sincronizar().catch(() => {});
}

async function sincronizar() {
  const r = await fetch('/api/estado', {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rev, dados: estado }),
  }).catch(() => null);
  if (!r || !r.ok) return false;
  rev = (await r.json()).rev;
  $('#sync-status').textContent = `Sincronizado com a nuvem (rev ${rev}) às ${new Date().toLocaleTimeString('pt-BR')}.`;
  return true;
}

async function carregarNuvem() {
  const r = await fetch('/api/estado').catch(() => null);
  if (!r || !r.ok) return;
  const corpo = await r.json().catch(() => null);
  if (corpo && corpo.dados) { estado = corpo.dados; rev = corpo.rev || 0; }
}

// ---------- navegação: menu ☰, cada aba em janela solta ----------
const abaAtual = new URLSearchParams(location.search).get('aba') || 'diario';
$$('[data-pagina]').forEach((s) => { s.hidden = s.dataset.pagina !== abaAtual; });
document.title = `Command Desk — ${abaAtual[0].toUpperCase()}${abaAtual.slice(1)}`;
$('#menu-btn').addEventListener('click', (e) => { e.stopPropagation(); $('#menu').hidden = !$('#menu').hidden; });
document.addEventListener('click', () => { $('#menu').hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#menu').hidden = true; });
const ROTULOS_ABA = { diario: '📅 Diário', hub: '🌐 Hub', lab: '🧪 LAB', assistente: '💬 Assistente', code: '🛠️ Code', polites: '📈 Polites' };
function ordemMenu() {
  const conhecidas = Object.keys(ROTULOS_ABA);
  const ordem = (Array.isArray(estado.menuOrdem) ? estado.menuOrdem : []).filter((a, i, l) => conhecidas.includes(a) && l.indexOf(a) === i);
  for (const a of conhecidas) if (!ordem.includes(a)) ordem.push(a);
  return ordem;
}
function renderMenu() {
  const caixa = $('#menu-itens');
  caixa.innerHTML = '';
  ordemMenu().forEach((aba, idx) => {
    const item = document.createElement('div');
    item.className = 'menu-item'; item.dataset.aba = aba; item.dataset.idx = idx;
    item.innerHTML = `<button type="button">${ROTULOS_ABA[aba]}</button><span class="alca" title="Arrastar para reordenar">⠿</span>`;
    item.querySelector('button').addEventListener('click', () => {
      const url = `?aba=${aba}`;
      const janela = window.open(url, `command-desk-${aba}`);
      if (janela) janela.focus(); else location.href = url;
    });
    arrastarPorPonteiro(item, item.querySelector('.alca'), (de, para) => {
      estado.menuOrdem = ordemMenu();
      const [movida] = estado.menuOrdem.splice(de, 1);
      estado.menuOrdem.splice(para, 0, movida);
      salvar(); renderMenu();
    });
    caixa.appendChild(item);
  });
}
// Arrastar com Pointer Events: funciona com mouse e com toque, sem rolar a
// página nem disparar o clique que abre a aba.
function arrastarPorPonteiro(item, alca, aoMover) {
  alca.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    const lista = item.parentElement;
    const de = Number(item.dataset.idx);
    let para = de;
    item.classList.add('arrastando');
    alca.setPointerCapture(e.pointerId);
    const moverPonteiro = (ev) => {
      const irmaos = [...lista.children];
      para = irmaos.findIndex((el) => {
        const r = el.getBoundingClientRect();
        return ev.clientY < r.top + r.height / 2;
      });
      if (para === -1) para = irmaos.length - 1;
    };
    const soltar = () => {
      alca.removeEventListener('pointermove', moverPonteiro);
      alca.removeEventListener('pointerup', soltar);
      alca.removeEventListener('pointercancel', soltar);
      item.classList.remove('arrastando');
      if (para !== de) aoMover(de, para);
    };
    alca.addEventListener('pointermove', moverPonteiro);
    alca.addEventListener('pointerup', soltar);
    alca.addEventListener('pointercancel', soltar);
  });
}

// ---------- arrastar para reordenar (sem abrir o link) ----------
function arrastavel(el, aoMover) {
  el.draggable = true;
  el.addEventListener('dragstart', (e) => { el.classList.add('arrastando'); e.dataTransfer.setData('text/plain', el.dataset.idx); });
  el.addEventListener('dragend', () => el.classList.remove('arrastando'));
  el.addEventListener('dragover', (e) => e.preventDefault());
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    const de = Number(e.dataTransfer.getData('text/plain'));
    const para = Number(el.dataset.idx);
    if (!Number.isNaN(de) && de !== para) aoMover(de, para);
  });
}
const mover = (lista, de, para) => { const [i] = lista.splice(de, 1); lista.splice(para, 0, i); };

// ---------- Acesso Rápido ----------
function renderAcesso() {
  const caixa = $('#acesso-lista');
  caixa.innerHTML = '';
  estado.acesso.forEach((link, idx) => {
    const chip = document.createElement('span');
    chip.className = 'chip'; chip.dataset.idx = idx;
    chip.innerHTML = `<a href="${esc(link.url)}" target="_blank" rel="noopener">${esc(link.nome)}</a><button class="x" title="Excluir">✕</button>`;
    chip.querySelector('.x').addEventListener('click', () => { estado.acesso.splice(idx, 1); salvar(); renderAcesso(); });
    arrastavel(chip, (de, para) => { mover(estado.acesso, de, para); salvar(); renderAcesso(); });
    caixa.appendChild(chip);
  });
}
$('#acesso-add').addEventListener('click', () => { $('#acesso-form').hidden = false; });
$('#acesso-form [data-cancelar]').addEventListener('click', () => { $('#acesso-form').hidden = true; });
$('#acesso-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  estado.acesso.push({ id: uid(), nome: String(f.get('nome')).trim(), url: String(f.get('url')).trim() });
  e.target.reset(); e.target.hidden = true; salvar(); renderAcesso();
});

// ---------- seções recolhíveis ----------
$$('[data-secao]').forEach((card) => {
  const chave = card.dataset.secao;
  if (estado.recolhidas[chave]) card.classList.add('recolhida');
  card.querySelector('.secao-titulo').addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    card.classList.toggle('recolhida');
    estado.recolhidas[chave] = card.classList.contains('recolhida');
    salvar();
  });
});

// ---------- linhas editáveis genéricas ----------
function renderLinhas(el, lista, aoMudar) {
  el.innerHTML = '';
  lista.forEach((texto, idx) => {
    const linha = document.createElement('div');
    linha.className = 'linha';
    linha.innerHTML = `<input value="${esc(texto)}"><button class="x" title="Excluir">✕</button>`;
    linha.querySelector('input').addEventListener('change', (e) => { lista[idx] = e.target.value; aoMudar(); });
    linha.querySelector('.x').addEventListener('click', () => { lista.splice(idx, 1); aoMudar(); renderLinhas(el, lista, aoMudar); });
    el.appendChild(linha);
  });
  const add = document.createElement('button');
  add.className = 'mini discreto'; add.textContent = '➕ linha';
  add.addEventListener('click', () => { lista.push(''); aoMudar(); renderLinhas(el, lista, aoMudar); });
  el.appendChild(add);
}

// ---------- Hoje ----------
function renderHoje() {
  const h = estado.hoje;
  const data = h.data ? new Date(`${h.data}T12:00:00`).toLocaleDateString('pt-BR') : '';
  $('#hoje-meta').textContent = data + (h.atualizado ? ` · atualizado ${h.atualizado}` : '');
  renderLinhas($('#hoje-agenda'), h.agenda, salvar);
  renderLinhas($('#hoje-prioridades'), h.prioridades, salvar);
  renderLinhas($('#hoje-pendencias'), h.pendencias, salvar);
  const obs = $('#hoje-observacoes');
  obs.value = h.observacoes || '';
  obs.onchange = () => { h.observacoes = obs.value; salvar(); };
}

// ---------- Ações do Dia (rolam sem se perder) ----------
function renderAcoes() {
  const hoje = hojeISO();
  const caixa = $('#acoes-lista');
  caixa.innerHTML = '';
  const peso = { alta: 0, normal: 1, baixa: 2 };
  const ordenadas = [...estado.acoes].sort((a, b) =>
    (a.status === b.status ? 0 : a.status === 'aberta' ? -1 : 1) ||
    peso[a.prioridade] - peso[b.prioridade] ||
    String(a.prazo || '9999').localeCompare(String(b.prazo || '9999')));
  for (const acao of ordenadas) {
    const atrasada = acao.status === 'aberta' && acao.prazo && acao.prazo < hoje;
    const div = document.createElement('div');
    div.className = `acao${atrasada ? ' atrasada' : ''}${acao.status === 'concluida' ? ' concluida' : ''}`;
    div.innerHTML = `<input type="checkbox" ${acao.status === 'concluida' ? 'checked' : ''}>
      <span class="titulo-acao">${esc(acao.titulo)}</span>
      ${atrasada ? `<span class="selo">atrasada · prazo ${new Date(`${acao.prazo}T12:00:00`).toLocaleDateString('pt-BR')}</span>` : ''}
      <span class="meta">${esc(acao.prioridade)}</span><button class="x" title="Excluir">✕</button>`;
    div.querySelector('input').addEventListener('change', (e) => {
      acao.status = e.target.checked ? 'concluida' : 'aberta';
      acao.concluida_em = e.target.checked ? hoje : null;
      salvar(); renderAcoes();
    });
    div.querySelector('.x').addEventListener('click', () => {
      estado.acoes = estado.acoes.filter((a) => a.id !== acao.id); salvar(); renderAcoes();
    });
    caixa.appendChild(div);
  }
  if (!ordenadas.length) caixa.innerHTML = '<p class="diretriz">Nenhuma ação. Inclua a primeira acima.</p>';
}
$('#acao-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  estado.acoes.push({
    id: uid(), titulo: String(f.get('titulo')).trim(), origem: 'manual',
    criada_em: hojeISO(), prazo: String(f.get('prazo') || hojeISO()),
    prioridade: String(f.get('prioridade')), status: 'aberta', concluida_em: null, chave: '',
  });
  e.target.reset(); salvar(); renderAcoes();
});

// ---------- Decisões ----------
function renderDecisoes() {
  const caixa = $('#decisoes-lista');
  caixa.innerHTML = '';
  estado.decisoes.forEach((d, idx) => {
    const div = document.createElement('div');
    div.className = 'decisao';
    div.innerHTML = `<strong>${esc(d.assunto || 'Decisão')}</strong> — ${esc(d.texto)}
      <span class="meta">${esc(d.quando || '')}${d.prazo ? ` · prazo ${esc(d.prazo)}` : ''}${d.proximo ? ` · próximo passo: ${esc(d.proximo)}` : ''}</span>
      <button class="x" title="Excluir">✕</button>`;
    div.querySelector('.x').addEventListener('click', () => { estado.decisoes.splice(idx, 1); salvar(); renderDecisoes(); });
    caixa.appendChild(div);
  });
}
$('#decisao-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  estado.decisoes.unshift({
    id: uid(), assunto: String(f.get('assunto')).trim(), texto: String(f.get('texto')).trim(),
    prazo: String(f.get('prazo')).trim(), proximo: String(f.get('proximo')).trim(),
    quando: new Date().toLocaleString('pt-BR'),
  });
  e.target.reset(); salvar(); renderDecisoes();
});

// ---------- Diário de Bordo ----------
for (const [id, chave] of [['db-pratica', 'pratica'], ['db-hipoteses', 'hipoteses'], ['db-conhecimento', 'conhecimento']]) {
  const el = document.getElementById(id);
  el.value = estado.diario[chave] || '';
  el.addEventListener('change', () => { estado.diario[chave] = el.value; salvar(); });
}
$('#copiar-md').addEventListener('click', async (e) => {
  const md = `# Diário de Bordo — ${new Date().toLocaleDateString('pt-BR')}\n\n## 1. Prática & Execução de Hoje\n${estado.diario.pratica}\n\n## 2. Hipóteses, Alertas & Dificuldades\n${estado.diario.hipoteses}\n\n## 3. Conhecimento Consolidado & Próxima Ação\n${estado.diario.conhecimento}\n`;
  await navigator.clipboard.writeText(md).catch(() => {});
  e.target.textContent = '✅ Copiado';
  setTimeout(() => { e.target.textContent = '📋 Copiar .md'; }, 2000);
});

// ---------- Grade semanal ----------
const DIAS = ['hora', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
function renderGrade() {
  $('#grade-meta').textContent = `${estado.grade.length} blocos de rotina`;
  const caixa = $('#grade-tabela');
  const tabela = document.createElement('table');
  tabela.innerHTML = `<thead><tr>${['Hora', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom', ''].map((d) => `<th>${d}</th>`).join('')}</tr></thead>`;
  const corpo = document.createElement('tbody');
  estado.grade.forEach((bloco, idx) => {
    const tr = document.createElement('tr');
    for (const dia of DIAS) {
      const td = document.createElement('td');
      td.innerHTML = `<input value="${esc(bloco[dia] || '')}">`;
      td.querySelector('input').addEventListener('change', (e) => { bloco[dia] = e.target.value; salvar(); });
      tr.appendChild(td);
    }
    const td = document.createElement('td');
    td.innerHTML = '<button class="x" title="Excluir bloco">✕</button>';
    td.querySelector('.x').addEventListener('click', () => { estado.grade.splice(idx, 1); salvar(); renderGrade(); });
    tr.appendChild(td);
    corpo.appendChild(tr);
  });
  tabela.appendChild(corpo);
  caixa.innerHTML = '';
  caixa.appendChild(tabela);
}
$('#grade-add').addEventListener('click', () => {
  estado.grade.push({ id: uid(), hora: '', seg: '', ter: '', qua: '', qui: '', sex: '', sab: '', dom: '' });
  salvar(); renderGrade();
});

// ---------- Hub ----------
function renderHub() {
  const caixa = $('#hub-secoes');
  caixa.innerHTML = '';
  for (const secao of estado.hub) {
    const card = document.createElement('article');
    card.className = 'card hub-secao';
    card.style.borderTopColor = secao.cor;
    card.innerHTML = `<h2>${esc(secao.titulo)}</h2><div class="hub-links"></div>
      <form class="inline-form"><input name="nome" placeholder="Nome" required maxlength="120">
      <input name="url" placeholder="https://…" required><button class="mini" type="submit">➕</button></form>`;
    const lista = card.querySelector('.hub-links');
    secao.links.forEach((link, idx) => {
      const div = document.createElement('div');
      div.className = 'hub-link'; div.dataset.idx = idx; div.style.background = secao.cor;
      div.innerHTML = `<a href="${esc(link.url)}" target="_blank" rel="noopener">${esc(link.nome)}</a><button class="x" title="Excluir">✕</button>`;
      div.querySelector('.x').addEventListener('click', () => { secao.links.splice(idx, 1); salvar(); renderHub(); });
      arrastavel(div, (de, para) => { mover(secao.links, de, para); salvar(); renderHub(); });
      lista.appendChild(div);
    });
    card.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      secao.links.push({ id: uid(), nome: String(f.get('nome')).trim(), url: String(f.get('url')).trim() });
      salvar(); renderHub();
    });
    caixa.appendChild(card);
  }
}

// ---------- LAB ----------
function renderLab() {
  const corpo = $('#lab-tabela tbody');
  corpo.innerHTML = '';
  estado.lab.forEach((linha, idx) => {
    const tr = document.createElement('tr');
    tr.dataset.idx = idx;
    tr.innerHTML = `<td class="alca" title="Arrastar para reordenar">⠿</td>
      <td><input value="${esc(linha.ativo)}"></td>
      <td><input value="${esc(linha.estado)}"></td>
      <td><textarea rows="2">${esc(linha.diretriz)}</textarea></td>
      <td><button class="x" title="Excluir">✕</button></td>`;
    const [ativo, estadoEl] = tr.querySelectorAll('input');
    ativo.addEventListener('change', () => { linha.ativo = ativo.value; salvar(); });
    estadoEl.addEventListener('change', () => { linha.estado = estadoEl.value; salvar(); });
    tr.querySelector('textarea').addEventListener('change', (e) => { linha.diretriz = e.target.value; salvar(); });
    tr.querySelector('.x').addEventListener('click', () => { estado.lab.splice(idx, 1); salvar(); renderLab(); });
    arrastavel(tr, (de, para) => { mover(estado.lab, de, para); salvar(); renderLab(); });
    corpo.appendChild(tr);
  });
}
$('#lab-add').addEventListener('click', () => {
  estado.lab.push({ id: uid(), ativo: 'Novo ativo', estado: 'BACKLOG', diretriz: '' });
  salvar(); renderLab();
});

// ---------- Assistente ----------
function renderInbox() {
  const caixa = $('#inbox-lista');
  caixa.innerHTML = '';
  estado.inbox.forEach((m, idx) => {
    const div = document.createElement('div');
    div.className = 'inbox-item';
    div.innerHTML = `${esc(m.texto)}<span class="meta">${esc(m.quando)} · ${esc(m.status || 'aguardando assistente')}</span>
      ${m.resposta ? `<div>↩ ${esc(m.resposta)}</div>` : ''}<button class="x" title="Excluir">✕</button>`;
    div.querySelector('.x').addEventListener('click', () => { estado.inbox.splice(idx, 1); salvar(); renderInbox(); });
    caixa.appendChild(div);
  });
}
$('#inbox-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  estado.inbox.unshift({ id: uid(), texto: String(f.get('texto')).trim(), quando: new Date().toLocaleString('pt-BR'), status: 'aguardando assistente' });
  e.target.reset(); salvar(); renderInbox();
});

// ---------- Code ----------
$('#sync-agora').addEventListener('click', async () => {
  const ok = await sincronizar();
  if (!ok) $('#sync-status').textContent = 'Sem servidor de sincronização (abra pelo Worker publicado) — estado segue salvo localmente.';
});
$('#exportar').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(estado, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'command-desk-estado.json'; a.click();
});
$('#importar').addEventListener('change', async (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) return;
  estado = JSON.parse(await arquivo.text());
  salvar(); renderTudo();
});

// ---------- Polites: abertura/fechamento retráteis por dia ----------
function blocoPolites(titulo, bloco) {
  if (!bloco) return `<div class="polites-bloco"><h4>${titulo}</h4><p class="meta">Sem registro ainda.</p></div>`;
  const numeros = (bloco.numeros || []).map((n) => `<span>${esc(n.rotulo)}: <strong>${esc(n.valor)}</strong></span>`).join('');
  return `<div class="polites-bloco"><h4>${titulo}</h4><p>${esc(bloco.resumo)}</p>${numeros ? `<div class="polites-numeros">${numeros}</div>` : ''}</div>`;
}
function renderPolites() {
  const dias = [...(estado.polites || [])].sort((a, b) => String(b.data).localeCompare(String(a.data))).slice(0, 7);
  $('#polites-meta').textContent = dias.length ? `${dias.length} dia(s) de pregão` : '';
  const caixa = $('#polites-dias');
  caixa.innerHTML = dias.length ? '' : '<p class="diretriz">Nenhum dia de pregão registrado. Alimente pela rotina (POST /api/polites/alimentar).</p>';
  dias.forEach((dia, idx) => {
    const chave = `polites-${dia.data}`;
    const recolhido = chave in estado.recolhidas ? estado.recolhidas[chave] : idx > 0;
    const div = document.createElement('div');
    div.className = `polites-dia${recolhido ? ' recolhido' : ''}`;
    const rotulo = new Date(`${dia.data}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
    div.innerHTML = `<h3>${esc(rotulo)}<span class="seta">▾</span></h3>
      <div class="polites-corpo">${blocoPolites('🌅 Abertura', dia.abertura)}${blocoPolites('🌇 Fechamento', dia.fechamento)}</div>`;
    div.querySelector('h3').addEventListener('click', () => {
      div.classList.toggle('recolhido');
      estado.recolhidas[chave] = div.classList.contains('recolhido');
      salvar();
    });
    caixa.appendChild(div);
  });
}

function renderTudo() {
  renderMenu(); renderPolites();
  renderAcesso(); renderHoje(); renderAcoes(); renderDecisoes();
  renderGrade(); renderLinhas($('#divergencias-lista'), estado.divergencias, salvar);
  renderHub(); renderLab(); renderInbox();
}

carregarNuvem().then(renderTudo);
