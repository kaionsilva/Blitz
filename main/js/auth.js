// ============================================
//  BLITZ — auth.js
//  Login conectado ao PHP + MySQL
// ============================================

async function handleLogin() {
  const usuario = document.getElementById('username').value.trim();
  const senha   = document.getElementById('password').value;
  const btn     = document.querySelector('.btn-login');

  esconderErro();

  if (!usuario || !senha) {
    mostrarErro('Preencha todos os campos.');
    return;
  }

  btn.textContent = 'Verificando...';
  btn.disabled    = true;

  try {
    const resposta = await fetch('../php/login.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, senha })
    });

    const dados = await resposta.json();

    if (dados.sucesso) {
      localStorage.setItem('blitz_usuario', JSON.stringify({
        usuario: dados.usuario || usuario,
        nome:    dados.nome,
        tipo:    dados.tipo,
        login_em: new Date().toISOString()
      }));

      btn.textContent      = '✓ Acesso Liberado';
      btn.style.background = '#4a9e6b';

      setTimeout(() => {
        if (dados.tipo === 'admin') {
          window.location.href = 'dashboard.html';
        } else {
          window.location.href = 'vendas.html';
        }
      }, 800);

    } else {
      mostrarErro(dados.erro || 'Usuário ou senha incorretos.');
      btn.textContent = 'ACESSAR';
      btn.disabled    = false;
      shakePanel();
    }

  } catch (erro) {
    mostrarErro('Erro de conexão. Verifique se o servidor está rodando.');
    btn.textContent = 'ACESSAR';
    btn.disabled    = false;
  }
}

function mostrarErro(msg) {
  const el = document.getElementById('error-msg');
  el.textContent   = msg;
  el.style.display = 'block';
}

function esconderErro() {
  document.getElementById('error-msg').style.display = 'none';
}

function shakePanel() {
  const left = document.querySelector('.left-panel');
  left.style.animation = 'none';
  left.offsetHeight;
  left.style.animation = 'shake 0.4s ease';
}

function togglePassword() {
  const input = document.getElementById('password');
  const icon  = document.getElementById('eye-icon');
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

document.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleLogin();
});

const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%       { transform: translateX(-8px); }
    40%       { transform: translateX(8px); }
    60%       { transform: translateX(-5px); }
    80%       { transform: translateX(5px); }
  }`;
document.head.appendChild(shakeStyle);
