// ============================================
//  BLITZ — produtos.js
// ============================================

// ── Sessão ──────────────────────────────────
const sessao = JSON.parse(localStorage.getItem('blitz_usuario') || '{}');
if (!sessao.usuario) window.location.href = 'login.html';
document.getElementById('adminNome').textContent = sessao.nome || sessao.usuario || '—';

// ── Relógio ───────────────────────────────────
function atualizarRelogio() {
  const a = new Date();
  const h = String(a.getHours()).padStart(2,'0');
  const m = String(a.getMinutes()).padStart(2,'0');
  const s = String(a.getSeconds()).padStart(2,'0');
  document.getElementById('relogio').textContent = `${h}:${m}:${s}`;
}
atualizarRelogio();
setInterval(atualizarRelogio, 1000);

// ── Tema ──────────────────────────────────────
const html = document.documentElement;
aplicarTema(localStorage.getItem('blitz_tema') || 'escuro');

function aplicarTema(tema) {
  html.setAttribute('data-tema', tema);
  localStorage.setItem('blitz_tema', tema);
  const icone = document.getElementById('icone-tema');
  icone.src = tema === 'escuro' ? 'icons/sol.png' : 'icons/lua.png';
}

function alternarTema() {
  aplicarTema(html.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro');
}

function logout() {
  localStorage.removeItem('blitz_usuario');
  window.location.href = 'login.html';
}

// ── Estado local ─────────────────────────────
let todosProdutos  = [];
let todasCategorias = [];
let categoriaAtiva = '';
let idExcluir      = null;
let fotoSelecionada = null; // caminho do template selecionado

// ── Inicializa ────────────────────────────────
async function init() {
  await carregarCategorias();
  await carregarProdutos();
}

// ── Categorias ────────────────────────────────
async function carregarCategorias() {
  try {
    const res  = await fetch('php/produtos.php?acao=categorias');
    const data = await res.json();
    todasCategorias = data.categorias || [];

    // Filtros na barra
    const filtroCats = document.getElementById('filtroCats');
    todasCategorias.forEach(c => {
      const btn = document.createElement('button');
      btn.className    = 'cat-btn';
      btn.dataset.cat  = c.id;
      btn.textContent  = c.nome;
      btn.onclick      = () => selecionarCategoria(btn);
      filtroCats.appendChild(btn);
    });

    // Select do modal
    const sel = document.getElementById('prodCategoria');
    todasCategorias.forEach(c => {
      const opt = document.createElement('option');
      opt.value       = c.id;
      opt.textContent = c.nome;
      sel.appendChild(opt);
    });

  } catch (err) { console.error('Erro categorias:', err); }
}

function selecionarCategoria(btn) {
  document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  categoriaAtiva = btn.dataset.cat;
  renderizarProdutos();
}

// ── Produtos ──────────────────────────────────
async function carregarProdutos() {
  try {
    const res  = await fetch('php/produtos.php?acao=listar');
    const data = await res.json();
    todosProdutos = data.produtos || [];
    renderizarProdutos();
  } catch (err) { console.error('Erro produtos:', err); }
}

function filtrarProdutos() { renderizarProdutos(); }

function renderizarProdutos() {
  const busca = document.getElementById('campoBusca').value.toLowerCase();
  const grid  = document.getElementById('produtosGrid');

  let lista = todosProdutos;

  if (categoriaAtiva) {
    lista = lista.filter(p => String(p.categoria_id) === String(categoriaAtiva));
  }

  if (busca) {
    lista = lista.filter(p =>
      p.nome.toLowerCase().includes(busca) ||
      (p.codigo_barras || '').toLowerCase().includes(busca)
    );
  }

  if (lista.length === 0) {
    grid.innerHTML = `
      <div class="empty-produtos">
        <img src="icons/olhos-cruzados.png" width="54" height="54" alt="Vazio" style="opacity:0.3"/>
        <p>${todosProdutos.length === 0 ? 'Nenhum produto cadastrado ainda.' : 'Nenhum produto encontrado.'}</p>
        ${todosProdutos.length === 0 ? '<span>Clique em "Novo Produto" para começar.</span>' : ''}
      </div>`;
    return;
  }

  grid.innerHTML = lista.map(p => {
    const nomeCat    = todasCategorias.find(c => c.id == p.categoria_id)?.nome || '—';
    const preco      = Number(p.preco_venda).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
    const qtd        = Number(p.quantidade);
    const qtdMin     = Number(p.estoque_minimo);
    const classeQtd  = qtd === 0 ? 'zerado' : qtd <= qtdMin ? 'baixo' : '';
    const labelQtd   = qtd === 0 ? '⚠ Sem estoque' : qtd <= qtdMin ? `⚠ Estoque baixo: ${qtd}` : `Estoque: ${qtd}`;

    const fotoHtml = p.foto
      ? `<img class="produto-foto" src="${p.foto}" alt="${p.nome}" onerror="this.parentElement.innerHTML='<div class=produto-foto-placeholder><img src=icons/olhos-cruzados.png/></div>'">`
      : `<div class="produto-foto-placeholder"><img src="icons/olhos-cruzados.png"/></div>`;

    return `
      <div class="produto-card">
        ${fotoHtml}
        <div class="produto-info">
          <span class="produto-cat">${nomeCat}</span>
          <span class="produto-nome">${p.nome}</span>
          <span class="produto-preco">R$ ${preco}</span>
          <span class="produto-estoque ${classeQtd}">${labelQtd}</span>
        </div>
        <div class="produto-acoes">
          <button class="btn-editar" onclick="abrirModalEditar(${p.id})">✏ Editar</button>
          <button class="btn-excluir" onclick="abrirExcluir(${p.id}, '${p.nome.replace(/'/g,"\\'")}')">✕ Excluir</button>
        </div>
      </div>`;
  }).join('');
}

// ── Modal Novo ────────────────────────────────
function abrirModalNovo() {
  document.getElementById('modalTitulo').textContent = 'Novo Produto';
  document.getElementById('produtoId').value         = '';
  document.getElementById('prodNome').value          = '';
  document.getElementById('prodCategoria').value     = '';
  document.getElementById('prodPrecoVenda').value    = '';
  document.getElementById('prodPrecoCusto').value    = '';
  document.getElementById('prodQtd').value           = '';
  document.getElementById('prodQtdMin').value        = '5';
  document.getElementById('prodCodigo').value        = '';
  document.getElementById('modalErro').style.display = 'none';
  document.getElementById('fotoImg').src             = 'icons/olhos-cruzados.png';
  fotoSelecionada = null;
  trocarOpcaoFoto('upload');
  carregarTemplates();
  document.getElementById('modalOverlay').classList.add('aberto');
}

// ── Modal Editar ──────────────────────────────
function abrirModalEditar(id) {
  const p = todosProdutos.find(x => x.id == id);
  if (!p) return;

  document.getElementById('modalTitulo').textContent = 'Editar Produto';
  document.getElementById('produtoId').value         = p.id;
  document.getElementById('prodNome').value          = p.nome;
  document.getElementById('prodCategoria').value     = p.categoria_id;
  document.getElementById('prodPrecoVenda').value    = p.preco_venda;
  document.getElementById('prodPrecoCusto').value    = p.preco_custo;
  document.getElementById('prodQtd').value           = p.quantidade;
  document.getElementById('prodQtdMin').value        = p.estoque_minimo;
  document.getElementById('prodCodigo').value        = p.codigo_barras || '';
  document.getElementById('modalErro').style.display = 'none';
  document.getElementById('fotoImg').src             = p.foto || 'icons/olhos-cruzados.png';
  fotoSelecionada = p.foto || null;
  trocarOpcaoFoto('upload');
  carregarTemplates();
  document.getElementById('modalOverlay').classList.add('aberto');
}

function fecharModal() {
  document.getElementById('modalOverlay').classList.remove('aberto');
}

function fecharModalFora(e) {
  if (e.target === document.getElementById('modalOverlay')) fecharModal();
}

// ── Foto: trocar opção ────────────────────────
function trocarOpcaoFoto(opcao) {
  document.getElementById('painelUpload').style.display   = opcao === 'upload'   ? 'flex' : 'none';
  document.getElementById('painelTemplate').style.display = opcao === 'template' ? 'block' : 'none';
  document.getElementById('btnOpcUpload').classList.toggle('ativo',   opcao === 'upload');
  document.getElementById('btnOpcTemplate').classList.toggle('ativo', opcao === 'template');
}

// ── Preview de upload ─────────────────────────
function previewFoto(input) {
  if (!input.files || !input.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('fotoImg').src = e.target.result;
    fotoSelecionada = null; // será feito upload no salvar
  };
  reader.readAsDataURL(input.files[0]);
}

// ── Carregar templates da pasta photos/produtos/ ──
async function carregarTemplates() {
  try {
    const res  = await fetch('php/produtos.php?acao=templates');
    const data = await res.json();
    const grid = document.getElementById('templatesGrid');

    if (!data.templates || data.templates.length === 0) {
      grid.innerHTML = '<div class="template-loading">Nenhuma imagem na pasta photos/produtos/</div>';
      return;
    }

    grid.innerHTML = data.templates.map(t => `
      <div class="template-item ${fotoSelecionada === t.caminho ? 'selecionado' : ''}"
           onclick="selecionarTemplate('${t.caminho}', this)">
        <img src="${t.caminho}" alt="${t.nome}" loading="lazy"/>
      </div>`).join('');

  } catch (err) {
    document.getElementById('templatesGrid').innerHTML =
      '<div class="template-loading">Erro ao carregar templates.</div>';
  }
}

function selecionarTemplate(caminho, el) {
  document.querySelectorAll('.template-item').forEach(t => t.classList.remove('selecionado'));
  el.classList.add('selecionado');
  fotoSelecionada = caminho;
  document.getElementById('fotoImg').src = caminho;
}

// ── Salvar produto ────────────────────────────
async function salvarProduto() {
  const id         = document.getElementById('produtoId').value;
  const nome       = document.getElementById('prodNome').value.trim();
  const categoria  = document.getElementById('prodCategoria').value;
  const precoVenda = document.getElementById('prodPrecoVenda').value;
  const precoCusto = document.getElementById('prodPrecoCusto').value;
  const qtd        = document.getElementById('prodQtd').value;
  const qtdMin     = document.getElementById('prodQtdMin').value;
  const codigo     = document.getElementById('prodCodigo').value.trim();
  const inputFoto  = document.getElementById('inputFoto');

  const errDiv = document.getElementById('modalErro');
  errDiv.style.display = 'none';

  // Validações
  if (!nome)       { mostrarErroModal('Informe o nome do produto.');       return; }
  if (!categoria)  { mostrarErroModal('Selecione uma categoria.');          return; }
  if (!precoVenda) { mostrarErroModal('Informe o preço de venda.');         return; }
  if (qtd === '')  { mostrarErroModal('Informe a quantidade em estoque.');  return; }

  const btn = document.querySelector('.btn-salvar');
  btn.textContent = 'Salvando...';
  btn.disabled    = true;

  try {
    // Se tiver arquivo de upload, envia primeiro
    let fotoFinal = fotoSelecionada;
    if (inputFoto.files && inputFoto.files[0]) {
      const formData = new FormData();
      formData.append('foto', inputFoto.files[0]);
      const upRes  = await fetch('php/upload.php', { method: 'POST', body: formData });
      const upData = await upRes.json();
      if (upData.caminho) fotoFinal = upData.caminho;
    }

    const payload = {
      acao:        id ? 'editar' : 'criar',
      id, nome, categoria_id: categoria,
      preco_venda: precoVenda, preco_custo: precoCusto || 0,
      quantidade: qtd, estoque_minimo: qtdMin || 5,
      codigo_barras: codigo || null,
      foto: fotoFinal || null
    };

    const res  = await fetch('php/produtos.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.sucesso) {
      fecharModal();
      await carregarProdutos();
    } else {
      mostrarErroModal(data.erro || 'Erro ao salvar produto.');
    }

  } catch (err) {
    mostrarErroModal('Erro de conexão com o servidor.');
  }

  btn.textContent = 'Salvar produto';
  btn.disabled    = false;
}

function mostrarErroModal(msg) {
  const el = document.getElementById('modalErro');
  el.textContent   = msg;
  el.style.display = 'block';
}

// ── Excluir ───────────────────────────────────
function abrirExcluir(id, nome) {
  idExcluir = id;
  document.getElementById('excluirNome').textContent = nome;
  document.getElementById('modalExcluirOverlay').classList.add('aberto');
}

function fecharExcluir() {
  document.getElementById('modalExcluirOverlay').classList.remove('aberto');
  idExcluir = null;
}

function fecharExcluirFora(e) {
  if (e.target === document.getElementById('modalExcluirOverlay')) fecharExcluir();
}

async function confirmarExcluir() {
  if (!idExcluir) return;
  try {
    const res  = await fetch('php/produtos.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'excluir', id: idExcluir })
    });
    const data = await res.json();
    if (data.sucesso) {
      fecharExcluir();
      await carregarProdutos();
    }
  } catch (err) { console.error('Erro ao excluir:', err); }
}

// ── Inicia ────────────────────────────────────
init();
