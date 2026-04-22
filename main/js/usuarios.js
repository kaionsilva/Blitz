// ============================================
//  BLITZ — usuarios.js
// ============================================

const sessao = JSON.parse(localStorage.getItem('blitz_usuario') || '{}');
if (!sessao.usuario || sessao.tipo !== 'admin') window.location.href = 'login.html';
document.getElementById('adminNome').textContent = sessao.nome || sessao.usuario || '—';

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

let todosFuncionarios = [];
let idDesativar       = null;
let modoEdicao        = false;

// ── Carregar ──────────────────────────────────
async function carregarFuncionarios() {
  try {
    const res  = await fetch('php/usuarios.php?acao=listar');
    const data = await res.json();
    todosFuncionarios = data.funcionarios || [];
    filtrarFuncionarios();
  } catch(e) { console.error(e); }
}

// ── Filtrar ───────────────────────────────────
function filtrarFuncionarios() {
  const busca = document.getElementById('buscaFunc').value.toLowerCase();
  const lista = busca
    ? todosFuncionarios.filter(f => f.nome.toLowerCase().includes(busca) || f.usuario.toLowerCase().includes(busca))
    : todosFuncionarios;
  renderizarTabela(lista);
}

// ── Renderizar tabela ─────────────────────────
function renderizarTabela(lista) {
  const tbody = document.getElementById('tabelaFuncs');

  if (lista.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-text">Nenhum funcionário encontrado.</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map(f => {
    const iniciais  = f.nome.split(' ').slice(0,2).map(n=>n[0]).join('').toUpperCase();
    const dataObj   = new Date(f.criado_em);
    const dataBR    = dataObj.toLocaleDateString('pt-BR');
    const horaBR    = dataObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const ativo     = f.ativo == 1;
    const badgeAtivo = ativo
      ? '<span class="badge-status badge-ativo">Ativo</span>'
      : '<span class="badge-status badge-inativo">Inativo</span>';

    const btnToggle = ativo
      ? `<button class="btn-acao btn-acao-desativ" onclick="abrirDesativar(${f.id},'${f.nome.replace(/'/g,"\\'")}')">Desativar</button>`
      : `<button class="btn-acao btn-acao-ativar"  onclick="ativarFuncionario(${f.id})">Reativar</button>`;

    return `<tr>
      <td>
        <span class="func-avatar">${iniciais}</span>
        <span class="func-nome-cell">${f.nome}</span>
      </td>
      <td style="color:var(--text-muted);font-size:0.85rem;">@${f.usuario}</td>
      <td>
        <div class="data-cadastro">
          ${dataBR}
          <span>${horaBR}</span>
        </div>
      </td>
      <td>${badgeAtivo}</td>
      <td>
        <div class="acoes-cell">
          <button class="btn-acao btn-acao-edit" onclick="abrirEditar(${f.id})">Editar</button>
          ${btnToggle}
        </div>
      </td>
    </tr>`;
  }).join('');
}

// ── Modal Novo ────────────────────────────────
function abrirModalNovo() {
  modoEdicao = false;
  document.getElementById('modalTitulo').textContent    = 'Adicionar Funcionário';
  document.getElementById('funcId').value               = '';
  document.getElementById('funcNome').value             = '';
  document.getElementById('funcUsuario').value          = '';
  document.getElementById('funcSenha').value            = '';
  document.getElementById('senhaLabel').textContent     = 'Senha *';
  document.getElementById('senhaDica').textContent      = '';
  document.getElementById('modalErro').style.display    = 'none';
  document.getElementById('funcUsuario').disabled       = false;
  document.getElementById('modalOverlay').classList.add('aberto');
}

// ── Modal Editar ──────────────────────────────
function abrirEditar(id) {
  const f = todosFuncionarios.find(x => x.id == id);
  if (!f) return;
  modoEdicao = true;
  document.getElementById('modalTitulo').textContent    = 'Editar Funcionário';
  document.getElementById('funcId').value               = f.id;
  document.getElementById('funcNome').value             = f.nome;
  document.getElementById('funcUsuario').value          = f.usuario;
  document.getElementById('funcSenha').value            = '';
  document.getElementById('senhaLabel').textContent     = 'Nova senha (deixe em branco para manter)';
  document.getElementById('senhaDica').textContent      = 'Deixe em branco para não alterar a senha.';
  document.getElementById('modalErro').style.display    = 'none';
  document.getElementById('funcUsuario').disabled       = false;
  document.getElementById('modalOverlay').classList.add('aberto');
}

function fecharModal() {
  document.getElementById('modalOverlay').classList.remove('aberto');
}
function fecharModalFora(e) {
  if (e.target === document.getElementById('modalOverlay')) fecharModal();
}

function toggleSenhaModal() {
  const input = document.getElementById('funcSenha');
  const icon  = document.getElementById('eyeModal');
  if (input.type === 'password') {
    input.type = 'text';
    icon.innerHTML = `
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
      <line x1="1" y1="1" x2="23" y2="23"/>`;
  } else {
    input.type = 'password';
    icon.innerHTML = `
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
      <circle cx="12" cy="12" r="3"/>`;
  }
}

// ── Salvar funcionário ────────────────────────
async function salvarFuncionario() {
  const id      = document.getElementById('funcId').value;
  const nome    = document.getElementById('funcNome').value.trim();
  const usuario = document.getElementById('funcUsuario').value.trim();
  const senha   = document.getElementById('funcSenha').value;
  const errDiv  = document.getElementById('modalErro');
  errDiv.style.display = 'none';

  if (!nome)    { mostrarErroModal('Informe o nome completo.');        return; }
  if (!usuario) { mostrarErroModal('Informe o nome de usuário.');      return; }
  if (!modoEdicao && !senha) { mostrarErroModal('Informe a senha.');   return; }
  if (senha && senha.length < 4) { mostrarErroModal('Senha mínima de 4 caracteres.'); return; }

  const btn = document.querySelector('.btn-salvar');
  btn.textContent = 'Salvando...';
  btn.disabled    = true;

  try {
    const payload = { acao: modoEdicao ? 'editar' : 'criar', id, nome, usuario, senha: senha || null };
    const res  = await fetch('php/usuarios.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.sucesso) {
      fecharModal();
      await carregarFuncionarios();
    } else {
      mostrarErroModal(data.erro || 'Erro ao salvar.');
    }
  } catch(e) {
    mostrarErroModal('Erro de conexão.');
  }

  btn.textContent = 'Salvar';
  btn.disabled    = false;
}

function mostrarErroModal(msg) {
  const el = document.getElementById('modalErro');
  el.textContent   = msg;
  el.style.display = 'block';
}

// ── Desativar ─────────────────────────────────
function abrirDesativar(id, nome) {
  idDesativar = id;
  document.getElementById('desativarNome').textContent = nome;
  document.getElementById('modalDesativarOverlay').classList.add('aberto');
}
function fecharDesativar() {
  document.getElementById('modalDesativarOverlay').classList.remove('aberto');
  idDesativar = null;
}
function fecharDesativarFora(e) {
  if (e.target === document.getElementById('modalDesativarOverlay')) fecharDesativar();
}
async function confirmarDesativar() {
  if (!idDesativar) return;
  try {
    const res  = await fetch('php/usuarios.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'desativar', id: idDesativar })
    });
    const data = await res.json();
    if (data.sucesso) { fecharDesativar(); await carregarFuncionarios(); }
  } catch(e) { console.error(e); }
}

async function ativarFuncionario(id) {
  try {
    const res  = await fetch('php/usuarios.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'ativar', id })
    });
    const data = await res.json();
    if (data.sucesso) await carregarFuncionarios();
  } catch(e) { console.error(e); }
}

carregarFuncionarios();
