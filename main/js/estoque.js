// ============================================
//  BLITZ — estoque.js
// ============================================

const sessao = JSON.parse(localStorage.getItem('blitz_usuario') || '{}');
if (!sessao.usuario) window.location.href = 'login.html';
document.getElementById('adminNome').textContent = sessao.nome || sessao.usuario || '—';
document.getElementById('tipoBadge').textContent = sessao.tipo === 'admin' ? 'Admin' : 'Funcionário';

function atualizarRelogio() {
  const a = new Date();
  document.getElementById('relogio').textContent =
    [a.getHours(),a.getMinutes(),a.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':');
}
atualizarRelogio(); setInterval(atualizarRelogio, 1000);

const html = document.documentElement;
aplicarTema(localStorage.getItem('blitz_tema') || 'escuro');
function aplicarTema(tema) {
  html.setAttribute('data-tema', tema);
  localStorage.setItem('blitz_tema', tema);
  document.getElementById('icone-tema').src = tema === 'escuro' ? 'icons/sol.png' : 'icons/lua.png';
}
function alternarTema() { aplicarTema(html.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro'); }
function logout() { localStorage.removeItem('blitz_usuario'); window.location.href = 'login.html'; }

let todosProdutos = [];

async function carregarEstoque() {
  try {
    const res  = await fetch('php/produtos.php?acao=listar');
    const data = await res.json();
    todosProdutos = data.produtos || [];
    atualizarCards();
    filtrarEstoque();
  } catch(e) { console.error(e); }
}

function atualizarCards() {
  const total  = todosProdutos.length;
  const baixo  = todosProdutos.filter(p => Number(p.quantidade) > 0 && Number(p.quantidade) <= Number(p.estoque_minimo)).length;
  const zerado = todosProdutos.filter(p => Number(p.quantidade) === 0).length;
  document.getElementById('totalProd').textContent  = total;
  document.getElementById('totalBaixo').textContent = baixo;
  document.getElementById('totalZero').textContent  = zerado;
}

function filtrarEstoque() {
  const busca  = document.getElementById('buscaEstoque').value.toLowerCase();
  const status = document.getElementById('filtroStatus').value;
  const tbody  = document.getElementById('tabelaEstoque');

  let lista = todosProdutos;

  if (busca) lista = lista.filter(p => p.nome.toLowerCase().includes(busca) || (p.codigo_barras||'').includes(busca));

  if (status === 'normal')  lista = lista.filter(p => Number(p.quantidade) > Number(p.estoque_minimo));
  if (status === 'baixo')   lista = lista.filter(p => Number(p.quantidade) > 0 && Number(p.quantidade) <= Number(p.estoque_minimo));
  if (status === 'zerado')  lista = lista.filter(p => Number(p.quantidade) === 0);

  if (lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-text">Nenhum produto encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map(p => {
    const qtd    = Number(p.quantidade);
    const min    = Number(p.estoque_minimo);
    const status = qtd === 0 ? 'zerado' : qtd <= min ? 'baixo' : 'normal';
    const labels = { normal: 'Normal', baixo: '⚠ Estoque baixo', zerado: '✕ Sem estoque' };
    const foto   = p.foto
      ? `<img class="prod-mini-foto" src="${p.foto}" alt="${p.nome}" onerror="this.src='icons/olhos-cruzados.png'">`
      : `<img class="prod-mini-foto" src="icons/olhos-cruzados.png" alt="sem foto">`;

    return `<tr>
      <td>${foto}<span class="prod-mini-nome">${p.nome}</span></td>
      <td>${p.categoria_nome || '—'}</td>
      <td><strong>${qtd}</strong></td>
      <td>${min}</td>
      <td><span class="badge-status badge-${status}">${labels[status]}</span></td>
      <td style="font-size:0.78rem;color:var(--text-muted)">${p.codigo_barras || '—'}</td>
    </tr>`;
  }).join('');
}

carregarEstoque();
setInterval(carregarEstoque, 30000);
