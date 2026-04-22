<?php
// ============================================
//  BLITZ — login.php (API)
//  Coloque em: Blitz/MAIN/php/login.php
// ============================================

session_start();
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once 'conexao.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['erro' => 'Método não permitido.']);
    exit;
}

$dados   = json_decode(file_get_contents('php://input'), true);
$usuario = trim($dados['usuario'] ?? '');
$senha   = $dados['senha'] ?? '';

if (empty($usuario) || empty($senha)) {
    echo json_encode(['erro' => 'Preencha todos os campos.']);
    exit;
}

$conn = conectar();
$stmt = $conn->prepare("SELECT id, nome, senha, tipo FROM usuarios WHERE usuario = ? AND ativo = 1");
$stmt->bind_param('s', $usuario);
$stmt->execute();
$resultado = $stmt->get_result();
$user = $resultado->fetch_assoc();
$stmt->close();
$conn->close();

if ($user && password_verify($senha, $user['senha'])) {
    $_SESSION['blitz_id']      = $user['id'];
    $_SESSION['blitz_nome']    = $user['nome'];
    $_SESSION['blitz_tipo']    = $user['tipo'];
    $_SESSION['blitz_usuario'] = $usuario;

    echo json_encode([
        'sucesso' => true,
        'tipo'    => $user['tipo'],
        'nome'    => $user['nome']
    ]);
} else {
    echo json_encode(['erro' => 'Usuário ou senha incorretos.']);
}
?>
