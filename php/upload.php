<?php
// ============================================
//  BLITZ — upload.php
//  Gerencia upload de fotos de produtos
//  Coloque em: Blitz/MAIN/php/upload.php
// ============================================

session_start();
header('Content-Type: application/json');

// Proteção: só admin
if (!isset($_SESSION['blitz_tipo']) || $_SESSION['blitz_tipo'] !== 'admin') {
    echo json_encode(['erro' => 'Acesso negado.']);
    exit;
}

if (!isset($_FILES['foto']) || $_FILES['foto']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(['erro' => 'Nenhum arquivo enviado.']);
    exit;
}

$arquivo  = $_FILES['foto'];
$ext      = strtolower(pathinfo($arquivo['name'], PATHINFO_EXTENSION));
$extOk    = ['jpg', 'jpeg', 'png', 'webp'];
$tamanho  = $arquivo['size'];

if (!in_array($ext, $extOk)) {
    echo json_encode(['erro' => 'Formato inválido. Use JPG, PNG ou WEBP.']);
    exit;
}

if ($tamanho > 3 * 1024 * 1024) {
    echo json_encode(['erro' => 'Imagem muito grande. Máximo 3MB.']);
    exit;
}

// Pasta de destino: photos/uploads/
$pasta = dirname(__DIR__) . '/photos/uploads/';
if (!is_dir($pasta)) {
    mkdir($pasta, 0755, true);
}

$nomeArquivo = uniqid('prod_') . '.' . $ext;
$destino     = $pasta . $nomeArquivo;

if (move_uploaded_file($arquivo['tmp_name'], $destino)) {
    echo json_encode([
        'sucesso' => true,
        'caminho' => '../photos/uploads/' . $nomeArquivo
    ]);
} else {
    echo json_encode(['erro' => 'Falha ao salvar imagem.']);
}
?>
