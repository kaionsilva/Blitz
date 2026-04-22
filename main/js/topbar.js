// ============================================
//  BLITZ — topbar.js
//  Perfil + Notificações compartilhados
//  Incluir em todas as páginas
// ============================================

(function () {

  // ── Sessão ──────────────────────────────────
  const sessao = JSON.parse(localStorage.getItem('blitz_usuario') || '{}');
  if (!sessao.usuario) { window.location.href = 'login.html'; return; }

  const nomeCompleto = sessao.nome || sessao.usuario || '—';
  const tipoLabel    = sessao.tipo === 'admin' ? 'Administrador' : 'Funcionário';
  const loginEm      = sessao.login_em ? new Date(sessao.login_em) : new Date();

  // Preenche dados do perfil
  const elNome = document.getElementById('perfilDropNome');
  const elTipo = document.getElementById('perfilDropTipo');
  if (elNome) elNome.textContent = nomeCompleto;
  if (elTipo) elTipo.textContent = tipoLabel;

  // Restaura foto salva
  const fotoSalva = localStorage.getItem('blitz_foto_perfil');
  if (fotoSalva) {
    const f1 = document.getElementById('perfilFoto');
    const f2 = document.getElementById('perfilFotoDrop');
    if (f1) f1.src = fotoSalva;
    if (f2) f2.src = fotoSalva;
  }

  // ── Relógio ────────────────────────────────
  function atualizarRelogio() {
    const a = new Date();
    const el = document.getElementById('relogio');
    if (el) el.textContent =
      [a.getHours(), a.getMinutes(), a.getSeconds()]
        .map(n => String(n).padStart(2,'0')).join(':');
  }
  atualizarRelogio();
  setInterval(atualizarRelogio, 1000);

  // ── Tempo de sessão ─────────────────────────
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

  // ── Tema ──────────────────────────────────
  const html = document.documentElement;
  aplicarTema(localStorage.getItem('blitz_tema') || 'escuro');

  function aplicarTema(tema) {
    html.setAttribute('data-tema', tema);
    localStorage.setItem('blitz_tema', tema);
    const icone = document.getElementById('icone-tema');
    if (icone) icone.src = tema === 'escuro' ? 'icons/sol.png' : 'icons/lua.png';
  }

  window.alternarTema = function () {
    aplicarTema(html.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro');
  };

  // ── Logout ──────────────────────────────────
  window.logout = function () {
    localStorage.removeItem('blitz_usuario');
    window.location.href = 'login.html';
  };

  // ── Perfil toggle ────────────────────────────
  window.togglePerfil = function () {
    const drop = document.getElementById('perfilDropdown');
    const seta = document.getElementById('perfilSeta');
    const aberto = drop.classList.toggle('aberto');
    if (seta) seta.style.transform = aberto ? 'rotate(180deg)' : 'rotate(0deg)';
    document.getElementById('notifDropdown')?.classList.remove('aberto');
  };

  // ── Foto de perfil ────────────────────────────
  window.alterarFotoPerfil = function (input) {
    if (!input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = e => {
      const src = e.target.result;
      const f1 = document.getElementById('perfilFoto');
      const f2 = document.getElementById('perfilFotoDrop');
      if (f1) f1.src = src;
      if (f2) f2.src = src;
      localStorage.setItem('blitz_foto_perfil', src);
    };
    reader.readAsDataURL(input.files[0]);
  };

  // ══════════════════════════════
  //  NOTIFICAÇÕES
  // ══════════════════════════════
  let notificacoes = JSON.parse(localStorage.getItem('blitz_notificacoes') || '[]');

  window.toggleNotif = function () {
    const drop = document.getElementById('notifDropdown');
    drop.classList.toggle('aberto');
    document.getElementById('perfilDropdown')?.classList.remove('aberto');
    const seta = document.getElementById('perfilSeta');
    if (seta) seta.style.transform = 'rotate(0deg)';
    notificacoes = notificacoes.map(n => ({...n, vista: true}));
    salvarNotificacoes();
    atualizarBadge();
  };

  window.adicionarNotificacao = function (tipo, mensagem) {
    const icones = { venda: '💰', cancelamento: '❌', erro: '⚠️', estoque: '📦' };
    notificacoes.unshift({
      id: Date.now(), tipo, mensagem,
      icone: icones[tipo] || '🔔',
      hora: new Date().toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'}),
      vista: false
    });
    if (notificacoes.length > 30) notificacoes = notificacoes.slice(0, 30);
    salvarNotificacoes();
    renderizarNotificacoes();
    atualizarBadge();
  };

  window.limparNotificacoes = function () {
    notificacoes = [];
    salvarNotificacoes();
    renderizarNotificacoes();
    atualizarBadge();
  };

  function salvarNotificacoes() {
    localStorage.setItem('blitz_notificacoes', JSON.stringify(notificacoes));
  }

  function atualizarBadge() {
    const nv    = notificacoes.filter(n => !n.vista).length;
    const badge = document.getElementById('notifBadge');
    const icone = document.getElementById('notifIcone');
    if (!badge || !icone) return;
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
    if (!lista) return;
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

  // ── Fecha ao clicar fora ─────────────────────
  document.addEventListener('click', e => {
    const pw = document.getElementById('perfilWrapper');
    const nw = document.getElementById('notifWrapper');
    if (pw && !pw.contains(e.target)) {
      document.getElementById('perfilDropdown')?.classList.remove('aberto');
      const seta = document.getElementById('perfilSeta');
      if (seta) seta.style.transform = 'rotate(0deg)';
    }
    if (nw && !nw.contains(e.target)) {
      document.getElementById('notifDropdown')?.classList.remove('aberto');
    }
  });

})();
