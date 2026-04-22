// ============================================
//  BLITZ — vendas.js
// ============================================

const sessao = JSON.parse(localStorage.getItem('blitz_usuario') || '{}');
if (!sessao.usuario) window.location.href = 'login.html';

const isAdmin = sessao.tipo === 'admin';
document.getElementById('adminNome').textContent  = sessao.nome || sessao.usuario || '—';
document.getElementById('tipoBadge').textContent  = isAdmin ? 'Admin' : 'Funcionário';

// Oculta links exclusivos do admin para funcionários
if (!isAdmin) {
  const lp = document.getElementById('linkProdutos');
  const lu = document.getElementById('linkUsuarios');
  if (lp) lp.style.display = 'none';
  if (lu) lu.style.display = 'none';
}

// ── Relógio ──────────────────────────────────
function atualizarRelogio() {
  const a = new Date();
  document.getElementById('relogio').textContent =
    [a.getHours(), a.getMinutes(), a.getSeconds()]
    .map(n => String(n).padStart(2,'0')).join(':');
}
atualizarRelogio();
setInterval(atualizarRelogio, 1000);

// ── Tema ─────────────────────────────────────
const html = document.documentElement;
aplicarTema(localStorage.getItem('blitz_tema') || 'escuro');
function aplicarTema(tema) {
  html.setAttribute('data-tema', tema);
  localStorage.setItem('blitz_tema', tema);
  document.getElementById('icone-tema').src = tema === 'escuro' ? 'icons/sol.png' : 'icons/lua.png';
}
function alternarTema() {
  aplicarTema(html.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro');
}
function logout() {
  localStorage.removeItem('blitz_usuario');
  window.location.href = 'login.html';
}

// ── Estado ───────────────────────────────────
let todosProdutos   = [];
let todasCategorias = [];
let carrinho        = [];
let catVendaAtiva   = '';
let pagamentoSel    = 'dinheiro';
let barcodeAtivo    = false;
let barcodeBuffer   = '';
let barcodeTimer    = null;

// ── Init ─────────────────────────────────────
async function init() {
  await carregarCategorias();
  await carregarProdutos();
  await carregarMinhasVendas();
}

// ── Categorias ────────────────────────────────
async function carregarCategorias() {
  try {
    const res  = await fetch('php/produtos.php?acao=categorias');
    const data = await res.json();
    todasCategorias = data.categorias || [];
    const sidebar = document.getElementById('catsSidebar');
    todasCategorias.forEach(c => {
      const btn = document.createElement('button');
      btn.className   = 'cat-side-btn';
      btn.dataset.cat = c.id;
      btn.textContent = c.nome;
      btn.onclick     = () => selecionarCatVenda(btn);
      sidebar.appendChild(btn);
    });
  } catch(e) { console.error(e); }
}

function selecionarCatVenda(btn) {
  document.querySelectorAll('.cat-side-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  catVendaAtiva = btn.dataset.cat || '';
  renderizarProdutosVenda();
}

// ── Produtos ─────────────────────────────────
async function carregarProdutos() {
  try {
    const res  = await fetch('php/produtos.php?acao=listar');
    const data = await res.json();
    todosProdutos = data.produtos || [];
  } catch(e) { console.error(e); }
}

function filtrarProdutosVenda() { renderizarProdutosVenda(); }

function renderizarProdutosVenda() {
  const busca = document.getElementById('buscaVenda').value.toLowerCase();
  const grid  = document.getElementById('produtosVendaGrid');

  let lista = todosProdutos;
  if (catVendaAtiva) lista = lista.filter(p => String(p.categoria_id) === String(catVendaAtiva));
  if (busca) lista = lista.filter(p =>
    p.nome.toLowerCase().includes(busca) ||
    (p.codigo_barras || '').toLowerCase().includes(busca)
  );

  if (lista.length === 0) {
    grid.innerHTML = '<div class="empty-text">Nenhum produto encontrado.</div>';
    return;
  }

  grid.innerHTML = lista.map(p => {
    const semEst = Number(p.quantidade) === 0;
    const preco  = Number(p.preco_venda).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const foto   = p.foto
      ? `<img class="prod-venda-foto" src="${p.foto}" alt="${p.nome}" onerror="this.parentElement.innerHTML='<div class=prod-venda-placeholder><img src=icons/olhos-cruzados.png></div>'">`
      : `<div class="prod-venda-placeholder"><img src="icons/olhos-cruzados.png"/></div>`;

    return `
      <div class="prod-venda-card ${semEst ? 'sem-estoque' : ''}"
           onclick="${semEst ? '' : `adicionarAoCarrinho(${p.id})`}">
        ${foto}
        <div class="prod-venda-info">
          <span class="prod-venda-nome">${p.nome}</span>
          <span class="prod-venda-preco">R$ ${preco}</span>
          <span class="prod-venda-qtd">${semEst ? '⚠ Sem estoque' : `Estoque: ${p.quantidade}`}</span>
        </div>
      </div>`;
  }).join('');
}

// ── Carrinho ─────────────────────────────────
function adicionarAoCarrinho(prodId) {
  const prod = todosProdutos.find(p => p.id == prodId);
  if (!prod || Number(prod.quantidade) === 0) return;

  const item = carrinho.find(i => i.id == prodId);
  const maxQtd = Number(prod.quantidade);

  if (item) {
    if (item.qtd >= maxQtd) return;
    item.qtd++;
  } else {
    carrinho.push({ id: prod.id, nome: prod.nome, preco: Number(prod.preco_venda), qtd: 1, maxQtd });
  }
  renderizarCarrinho();
}

function alterarQtd(prodId, delta) {
  const idx  = carrinho.findIndex(i => i.id == prodId);
  if (idx === -1) return;
  carrinho[idx].qtd += delta;
  if (carrinho[idx].qtd <= 0) carrinho.splice(idx, 1);
  renderizarCarrinho();
}

function removerItem(prodId) {
  carrinho = carrinho.filter(i => i.id != prodId);
  renderizarCarrinho();
}

function renderizarCarrinho() {
  const div = document.getElementById('carrinhoItens');

  if (carrinho.length === 0) {
    div.innerHTML = '<div class="empty-text">Nenhum item adicionado.</div>';
    document.getElementById('subtotal').textContent  = 'R$ 0,00';
    document.getElementById('totalVenda').textContent = 'R$ 0,00';
    return;
  }

  div.innerHTML = carrinho.map(i => {
    const sub = (i.preco * i.qtd).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    return `
      <div class="carrinho-item">
        <span class="ci-nome">${i.nome}</span>
        <div class="ci-qtd-ctrl">
          <button class="ci-btn" onclick="alterarQtd(${i.id}, -1)">−</button>
          <span class="ci-qtd">${i.qtd}</span>
          <button class="ci-btn" onclick="alterarQtd(${i.id}, 1)">+</button>
        </div>
        <span class="ci-preco">R$ ${sub}</span>
        <button class="ci-remover" onclick="removerItem(${i.id})">✕</button>
      </div>`;
  }).join('');

  const total = carrinho.reduce((s, i) => s + i.preco * i.qtd, 0);
  const fmt   = total.toLocaleString('pt-BR', { minimumFractionDigits: 2 });
  document.getElementById('subtotal').textContent   = 'R$ ' + fmt;
  document.getElementById('totalVenda').textContent = 'R$ ' + fmt;
}

// ── Pagamento ─────────────────────────────────
function selecionarPag(btn) {
  document.querySelectorAll('.pag-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  pagamentoSel = btn.dataset.pag;
}

// ── Telas ─────────────────────────────────────
function abrirNovaVenda() {
  carrinho = [];
  renderizarCarrinho();
  renderizarProdutosVenda();
  document.getElementById('telaResumo').style.display   = 'none';
  document.getElementById('telaNovaVenda').style.display = 'block';
  document.getElementById('buscaVenda').focus();
}

function cancelarVenda() {
  carrinho = [];
  document.getElementById('telaNovaVenda').style.display = 'none';
  document.getElementById('telaResumo').style.display    = 'block';
}

// ── Finalizar venda ───────────────────────────
async function finalizarVenda() {
  if (carrinho.length === 0) {
    mostrarErroVenda('Adicione pelo menos um produto.'); return;
  }
  document.getElementById('erroVenda').style.display = 'none';
  const btn = document.querySelector('.btn-finalizar');
  btn.textContent = 'Finalizando...';
  btn.disabled    = true;

  try {
    const res  = await fetch('php/vendas.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itens:      carrinho.map(i => ({ produto_id: i.id, quantidade: i.qtd, preco_unit: i.preco })),
        pagamento:  pagamentoSel,
        total:      carrinho.reduce((s,i) => s + i.preco * i.qtd, 0)
      })
    });
    const data = await res.json();

    if (data.sucesso) {
      cancelarVenda();
      await carregarProdutos();
      await carregarMinhasVendas();
    } else {
      mostrarErroVenda(data.erro || 'Erro ao finalizar venda.');
    }
  } catch(e) {
    mostrarErroVenda('Erro de conexão.');
  }
  btn.textContent = 'Finalizar venda';
  btn.disabled    = false;
}

function mostrarErroVenda(msg) {
  const el = document.getElementById('erroVenda');
  el.textContent   = msg;
  el.style.display = 'block';
}

// ── Minhas vendas hoje ────────────────────────
async function carregarMinhasVendas() {
  try {
    const res  = await fetch('php/vendas.php?acao=minhas');
    const data = await res.json();

    document.getElementById('minhasVendas').textContent =
      data.qtd_vendas ?? 0;
    document.getElementById('meuTotal').textContent =
      'R$ ' + (data.valor_total ?? '0,00');

    const tbody = document.getElementById('tabelaMinhasVendas');
    if (!data.vendas || data.vendas.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-text">Nenhuma venda hoje ainda.</td></tr>';
      return;
    }
    tbody.innerHTML = data.vendas.map(v => `
      <tr>
        <td>#${v.id}</td>
        <td>${v.qtd_itens} item(s)</td>
        <td style="text-transform:capitalize">${v.pagamento || '—'}</td>
        <td>R$ ${Number(v.total).toLocaleString('pt-BR',{minimumFractionDigits:2})}</td>
        <td>${new Date(v.criado_em).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</td>
      </tr>`).join('');
  } catch(e) { console.error(e); }
}

// ── Leitor de código de barras ────────────────
function toggleBarcode() {
  barcodeAtivo = !barcodeAtivo;
  document.getElementById('btnBarcode').classList.toggle('ativo', barcodeAtivo);
  if (barcodeAtivo) {
    document.getElementById('buscaVenda').placeholder = 'Aguardando leitura do código de barras...';
    document.getElementById('buscaVenda').focus();
  } else {
    document.getElementById('buscaVenda').placeholder = 'Buscar produto ou escanear código...';
    barcodeBuffer = '';
  }
}

// Captura sequência rápida do leitor (digita muito rápido + Enter)
document.addEventListener('keydown', e => {
  if (!barcodeAtivo) return;
  if (e.key === 'Enter') {
    if (barcodeBuffer.length > 4) {
      const prod = todosProdutos.find(p => p.codigo_barras === barcodeBuffer);
      if (prod) adicionarAoCarrinho(prod.id);
      else mostrarErroVenda(`Código "${barcodeBuffer}" não encontrado.`);
    }
    barcodeBuffer = '';
    clearTimeout(barcodeTimer);
  } else if (e.key.length === 1) {
    barcodeBuffer += e.key;
    clearTimeout(barcodeTimer);
    barcodeTimer = setTimeout(() => { barcodeBuffer = ''; }, 100);
  }
});

init();
