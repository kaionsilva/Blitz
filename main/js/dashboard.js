// ============================================
//  BLITZ — dashboard.js
// ============================================

// ── Sessão ──────────────────────────────────
const sessao = JSON.parse(localStorage.getItem('blitz_usuario') || '{}');
if (!sessao.usuario) window.location.href = 'login.html';

const nomeCompleto = sessao.nome || sessao.usuario || '—';
const tipoLabel    = sessao.tipo === 'admin' ? 'Administrador' : 'Funcionário';
const loginEm      = sessao.login_em ? new Date(sessao.login_em) : new Date();

// Preenche dados do perfil no dropdown
document.getElementById('perfilDropNome').textContent = nomeCompleto;
document.getElementById('perfilDropTipo').textContent = tipoLabel;

// Restaura foto salva
const fotoSalva = localStorage.getItem('blitz_foto_perfil');
if (fotoSalva) {
  document.getElementById('perfilFoto').src     = fotoSalva;
  document.getElementById('perfilFotoDrop').src = fotoSalva;
}

// ── Relógio ───────────────────────────────────
function atualizarRelogio() {
  const a = new Date();
  document.getElementById('relogio').textContent =
    [a.getHours(), a.getMinutes(), a.getSeconds()]
      .map(n => String(n).padStart(2,'0')).join(':');
}
atualizarRelogio();
setInterval(atualizarRelogio, 1000);

// ── Tempo de sessão ───────────────────────────
function atualizarTempoUso() {
  const diff = Math.floor((Date.now() - loginEm) / 1000);
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  let str = '';
  if (h > 0) str += `${h}h `;
  if (m > 0 || h > 0) str += `${m}min `;
  str += `${s}s`;
  const el = document.getElementById('tempoUso');
  if (el) el.textContent = str;
}
atualizarTempoUso();
setInterval(atualizarTempoUso, 1000);

// ── Tema ─────────────────────────────────────
const html = document.documentElement;
aplicarTema(localStorage.getItem('blitz_tema') || 'escuro');

function aplicarTema(tema) {
  html.setAttribute('data-tema', tema);
  localStorage.setItem('blitz_tema', tema);
  document.getElementById('icone-tema').src =
    tema === 'escuro' ? 'icons/sol.png' : 'icons/lua.png';
}
function alternarTema() {
  aplicarTema(html.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro');
}

// ── Logout ────────────────────────────────────
function logout() {
  localStorage.removeItem('blitz_usuario');
  window.location.href = 'login.html';
}

// ── Perfil toggle ─────────────────────────────
function togglePerfil() {
  const drop  = document.getElementById('perfilDropdown');
  const seta  = document.getElementById('perfilSeta');
  const aberto = drop.classList.toggle('aberto');
  seta.style.transform = aberto ? 'rotate(180deg)' : 'rotate(0deg)';
  seta.style.transition = 'transform 0.2s';
  // fecha notif se aberto
  document.getElementById('notifDropdown').classList.remove('aberto');
}

// ── Foto de perfil ────────────────────────────
function alterarFotoPerfil(input) {
  if (!input.files || !input.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    const src = e.target.result;
    document.getElementById('perfilFoto').src     = src;
    document.getElementById('perfilFotoDrop').src = src;
    localStorage.setItem('blitz_foto_perfil', src);
  };
  reader.readAsDataURL(input.files[0]);
}

// ══════════════════════════════════════════
//  NOTIFICAÇÕES
// ══════════════════════════════════════════
let notificacoes = JSON.parse(localStorage.getItem('blitz_notificacoes') || '[]');

function toggleNotif() {
  const drop = document.getElementById('notifDropdown');
  drop.classList.toggle('aberto');
  // fecha perfil se aberto
  document.getElementById('perfilDropdown').classList.remove('aberto');
  document.getElementById('perfilSeta').style.transform = 'rotate(0deg)';
  // marca como vistas
  notificacoes = notificacoes.map(n => ({...n, vista: true}));
  salvarNotificacoes();
  atualizarBadge();
}

function adicionarNotificacao(tipo, mensagem) {
  const icones = { venda: '💰', cancelamento: '❌', erro: '⚠️', estoque: '📦' };
  notificacoes.unshift({
    id: Date.now(), tipo, mensagem,
    icone: icones[tipo] || '🔔',
    hora:  new Date().toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}),
    vista: false
  });
  if (notificacoes.length > 30) notificacoes = notificacoes.slice(0, 30);
  salvarNotificacoes();
  renderizarNotificacoes();
  atualizarBadge();
}

function salvarNotificacoes() {
  localStorage.setItem('blitz_notificacoes', JSON.stringify(notificacoes));
}

function limparNotificacoes() {
  notificacoes = [];
  salvarNotificacoes();
  renderizarNotificacoes();
  atualizarBadge();
}

function atualizarBadge() {
  const nv    = notificacoes.filter(n => !n.vista).length;
  const badge = document.getElementById('notifBadge');
  const icone = document.getElementById('notifIcone');
  if (nv > 0) {
    badge.style.display = 'flex';
    badge.textContent   = nv > 9 ? '9+' : nv;
    icone.src = 'icons/notificacao-chegou.png';
  } else {
    badge.style.display = 'none';
    icone.src = 'icons/notificacao.png';
  }
}

function renderizarNotificacoes() {
  const lista = document.getElementById('notifLista');
  if (!notificacoes.length) {
    lista.innerHTML = '<div class="notif-vazia">Nenhuma notificação ainda.</div>';
    return;
  }
  lista.innerHTML = notificacoes.map(n => `
    <div class="notif-item ${n.vista ? '' : 'notif-nova'}">
      <span class="notif-icone">${n.icone}</span>
      <div class="notif-content">
        <span class="notif-msg">${n.mensagem}</span>
        <span class="notif-hora">${n.hora}</span>
      </div>
    </div>`).join('');
}

renderizarNotificacoes();
atualizarBadge();

// ── Fecha dropdowns ao clicar fora ───────────
document.addEventListener('click', e => {
  const pw = document.getElementById('perfilWrapper');
  const nw = document.getElementById('notifWrapper');
  if (!pw.contains(e.target)) {
    document.getElementById('perfilDropdown').classList.remove('aberto');
    document.getElementById('perfilSeta').style.transform = 'rotate(0deg)';
  }
  if (!nw.contains(e.target)) {
    document.getElementById('notifDropdown').classList.remove('aberto');
  }
});

// ── Datas ─────────────────────────────────────
function dataHoje() { return new Date().toISOString().split('T')[0]; }
const hoje = dataHoje();
document.getElementById('filtroInicio').value = hoje;
document.getElementById('filtroFim').value    = hoje;

// ── Modo filtro vs ao vivo ────────────────────
let modoFiltro    = false;
let dadosFiltrados = [];

function verificarModo() {
  const i = document.getElementById('filtroInicio').value;
  const f = document.getElementById('filtroFim').value;
  const func = document.getElementById('filtroFuncionario').value;
  modoFiltro = !(i === hoje && f === hoje) || func !== '';
}

function aplicarModoVisual() {
  const cards   = document.getElementById('cardsGrid');
  const titulo  = document.getElementById('tituloFuncionarios');
  const liveDot = document.getElementById('liveDot');
  const liveLabel = document.getElementById('liveLabel');
  const btnDl   = document.getElementById('btnDownload');
  const secVend = document.getElementById('secaoUltimasVendas');
  const cardP   = document.getElementById('cardProdutosBox');
  const cardE   = document.getElementById('cardEstoqueBox');

  if (modoFiltro) {
    titulo.textContent    = 'Vendas do período';
    liveDot.style.display = liveLabel.style.display = 'none';
    btnDl.style.display   = 'flex';
    secVend.style.display = 'none';
    cards.classList.add('modo-filtro');
    if (cardP) cardP.style.display = 'none';
    if (cardE) cardE.style.display = 'none';
  } else {
    titulo.textContent    = 'Funcionários — Vendas do período';
    liveDot.style.display = liveLabel.style.display = '';
    btnDl.style.display   = 'none';
    secVend.style.display = '';
    cards.classList.remove('modo-filtro');
    if (cardP) cardP.style.display = '';
    if (cardE) cardE.style.display = '';
  }
}

// ── Helpers ───────────────────────────────────
function tempoRelativo(d) {
  if (!d) return 'sem vendas';
  const diff = Math.floor((Date.now() - new Date(d)) / 1000);
  if (diff < 60)    return 'agora mesmo';
  if (diff < 3600)  return `última venda há ${Math.floor(diff/60)} min`;
  if (diff < 86400) return `última venda há ${Math.floor(diff/3600)}h`;
  return `última venda em ${new Date(d).toLocaleDateString('pt-BR')}`;
}
function formatarHora(d) { return d ? new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}) : '—'; }
function formatarData(d) { return d ? new Date(d).toLocaleDateString('pt-BR') : '—'; }
function formatarValor(v) { return 'R$ '+Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2}); }

// ── Carregar dados ────────────────────────────
let funcionariosCarregados = false;
let ultimoEstoqueBaixo     = 0;

async function carregarDados() {
  verificarModo();
  aplicarModoVisual();

  const inicio = document.getElementById('filtroInicio').value;
  const fim    = document.getElementById('filtroFim').value;
  const func   = document.getElementById('filtroFuncionario').value;
  const params = new URLSearchParams({
    data_inicio: inicio, data_fim: fim,
    ...(func ? {funcionario_id: func} : {})
  });

  try {
    const res  = await fetch(`php/dashboard_dados.php?${params}`);
    const data = await res.json();
    if (data.erro) { console.warn('API:', data.erro); return; }

    document.getElementById('cardVendas').textContent       = data.qtd_vendas    ?? 0;
    document.getElementById('cardValor').textContent        = 'R$ '+(data.valor_total ?? '0,00');
    document.getElementById('cardProdutos').textContent     = data.total_produtos ?? 0;
    document.getElementById('cardEstoqueBaixo').textContent = data.estoque_baixo  ?? 0;

    // Notificação automática de estoque
    const estBaixo = Number(data.estoque_baixo ?? 0);
    if (estBaixo > 0 && estBaixo > ultimoEstoqueBaixo) {
      adicionarNotificacao('estoque', `${estBaixo} produto(s) com estoque baixo!`);
    }
    ultimoEstoqueBaixo = estBaixo;

    if (!funcionariosCarregados && data.lista_funcionarios?.length) {
      const sel = document.getElementById('filtroFuncionario');
      data.lista_funcionarios.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f.id; opt.textContent = f.nome;
        sel.appendChild(opt);
      });
      funcionariosCarregados = true;
    }

    dadosFiltrados = data.funcionarios || [];
    renderizarFuncionarios(data.funcionarios);
    renderizarTabela(data.ultimas_vendas);

  } catch(err) { console.error('Dashboard:', err); }
}

function renderizarFuncionarios(lista) {
  const grid = document.getElementById('funcGrid');
  if (!lista || !lista.length) {
    grid.innerHTML = '<p class="empty-text">Nenhum funcionário cadastrado ainda.</p>';
    return;
  }
  grid.innerHTML = lista.map(f => `
    <div class="func-card ${!f.ultima_venda ? 'func-sem-venda' : ''}">
      <div class="func-nome">${f.nome}</div>
      <div class="func-vendas">${f.qtd_vendas} venda(s)</div>
      <div class="func-valor">${formatarValor(f.valor_total)}</div>
      <div class="func-tempo">${tempoRelativo(f.ultima_venda)}</div>
    </div>`).join('');
}

function renderizarTabela(lista) {
  const tbody = document.getElementById('tabelaVendas');
  if (!lista || !lista.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-text">Nenhuma venda registrada ainda.</td></tr>';
    return;
  }
  tbody.innerHTML = lista.map(v => `
    <tr>
      <td>#${v.id}</td><td>${v.funcionario}</td>
      <td>${formatarValor(v.total)}</td>
      <td>${formatarData(v.criado_em)} ${formatarHora(v.criado_em)}</td>
      <td class="tempo-venda">${tempoRelativo(v.criado_em)}</td>
    </tr>`).join('');
}

function downloadRelatorio() {
  const inicio = document.getElementById('filtroInicio').value;
  const fim    = document.getElementById('filtroFim').value;
  let csv = 'Funcionário;Vendas;Valor Total;Última Venda\n';
  if (!dadosFiltrados.length) { csv += 'Nenhum dado;;;'; }
  else dadosFiltrados.forEach(f => {
    const ul = f.ultima_venda ? `${formatarData(f.ultima_venda)} ${formatarHora(f.ultima_venda)}` : '—';
    csv += `${f.nome};${f.qtd_vendas};R$ ${Number(f.valor_total).toFixed(2).replace('.',',')};${ul}\n`;
  });
  const link = document.createElement('a');
  link.href     = URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'}));
  link.download = `relatorio_${inicio}_${fim}.csv`;
  link.click();
}

setInterval(() => { if (!modoFiltro) carregarDados(); }, 10000);
carregarDados();
