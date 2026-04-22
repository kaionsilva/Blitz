<?php
// ============================================
//  BLITZ — usuarios.php (API)
// ============================================

session_start();
header('Content-Type: application/json');
require_once 'conexao.php';

// Proteção: só admin
if (!isset($_SESSION['blitz_tipo']) || $_SESSION['blitz_tipo'] !== 'admin') {
    echo json_encode(['erro' => 'Acesso negado.']);
    exit;
}

$conn = conectar();
$acao = $_GET['acao'] ?? '';

// ── GET: listar funcionários ──────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $acao === 'listar') {
    $res   = $conn->query("SELECT id, nome, usuario, ativo, criado_em FROM usuarios WHERE tipo='funcionario' ORDER BY nome");
    $funcs = [];
    while ($row = $res->fetch_assoc()) $funcs[] = $row;
    echo json_encode(['funcionarios' => $funcs]);
    exit;
}

// ── POST ──────────────────────────────────────
$dados = json_decode(file_get_contents('php://input'), true);
$acao  = $dados['acao'] ?? '';

// ── Criar funcionário ─────────────────────────
if ($acao === 'criar') {
    $nome    = trim($dados['nome']    ?? '');
    $usuario = trim($dados['usuario'] ?? '');
    $senha   = $dados['senha'] ?? '';

    if (!$nome || !$usuario || !$senha) {
        echo json_encode(['erro' => 'Preencha todos os campos.']);
        exit;
    }

    // Verifica se usuário já existe
    $stmt = $conn->prepare("SELECT id FROM usuarios WHERE usuario = ?");
    $stmt->bind_param('s', $usuario);
    $stmt->execute();
    if ($stmt->get_result()->num_rows > 0) {
        echo json_encode(['erro' => 'Este nome de usuário já está em uso.']);
        exit;
    }

    $hash = password_hash($senha, PASSWORD_DEFAULT);
    $tipo = 'funcionario';
    $stmt = $conn->prepare("INSERT INTO usuarios (nome, usuario, senha, tipo) VALUES (?, ?, ?, ?)");
    $stmt->bind_param('ssss', $nome, $usuario, $hash, $tipo);

    if ($stmt->execute()) {
        echo json_encode(['sucesso' => true, 'id' => $conn->insert_id]);
    } else {
        echo json_encode(['erro' => 'Erro ao cadastrar funcionário.']);
    }
    exit;
}

// ── Editar funcionário ────────────────────────
if ($acao === 'editar') {
    $id      = intval($dados['id']      ?? 0);
    $nome    = trim($dados['nome']      ?? '');
    $usuario = trim($dados['usuario']   ?? '');
    $senha   = $dados['senha'] ?? null;

    if (!$nome || !$usuario) {
        echo json_encode(['erro' => 'Preencha nome e usuário.']);
        exit;
    }

    // Verifica duplicidade de usuário (exceto o próprio)
    $stmt = $conn->prepare("SELECT id FROM usuarios WHERE usuario = ? AND id != ?");
    $stmt->bind_param('si', $usuario, $id);
    $stmt->execute();
    if ($stmt->get_result()->num_rows > 0) {
        echo json_encode(['erro' => 'Este nome de usuário já está em uso.']);
        exit;
    }

    if ($senha) {
        $hash = password_hash($senha, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE usuarios SET nome=?, usuario=?, senha=? WHERE id=?");
        $stmt->bind_param('sssi', $nome, $usuario, $hash, $id);
    } else {
        $stmt = $conn->prepare("UPDATE usuarios SET nome=?, usuario=? WHERE id=?");
        $stmt->bind_param('ssi', $nome, $usuario, $id);
    }

    echo json_encode(['sucesso' => $stmt->execute()]);
    exit;
}

// ── Desativar / Ativar ────────────────────────
if ($acao === 'desativar' || $acao === 'ativar') {
    $id    = intval($dados['id'] ?? 0);
    $valor = $acao === 'ativar' ? 1 : 0;
    $stmt  = $conn->prepare("UPDATE usuarios SET ativo=? WHERE id=? AND tipo='funcionario'");
    $stmt->bind_param('ii', $valor, $id);
    echo json_encode(['sucesso' => $stmt->execute()]);
    exit;
}

echo json_encode(['erro' => 'Ação inválida.']);
$conn->close();
?>
