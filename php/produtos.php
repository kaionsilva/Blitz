<?php
// ============================================
//  BLITZ — produtos.php (API)
//  Coloque em: Blitz/MAIN/php/produtos.php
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
$acao = $_GET['acao'] ?? (json_decode(file_get_contents('php://input'), true)['acao'] ?? '');

// ── GET: listar produtos ──────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $acao === 'listar') {
    $sql = "
        SELECT p.*, c.nome as categoria_nome
        FROM produtos p
        JOIN categorias c ON c.id = p.categoria_id
        WHERE p.ativo = 1
        ORDER BY c.nome, p.nome
    ";
    $res      = $conn->query($sql);
    $produtos = [];
    while ($row = $res->fetch_assoc()) $produtos[] = $row;
    echo json_encode(['produtos' => $produtos]);
    exit;
}

// ── GET: categorias ───────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $acao === 'categorias') {
    $res  = $conn->query("SELECT id, nome FROM categorias ORDER BY nome");
    $cats = [];
    while ($row = $res->fetch_assoc()) $cats[] = $row;
    echo json_encode(['categorias' => $cats]);
    exit;
}

// ── GET: templates (imagens de photos/produtos/) ──
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $acao === 'templates') {
    // Caminho físico da pasta de templates
    $pasta   = dirname(__DIR__) . '/photos/produtos/';
    $baseUrl = '../photos/produtos/';
    $templates = [];

    if (is_dir($pasta)) {
        $exts  = ['jpg','jpeg','png','webp','gif'];
        $files = scandir($pasta);
        foreach ($files as $f) {
            $ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
            if (in_array($ext, $exts)) {
                $templates[] = [
                    'nome'    => pathinfo($f, PATHINFO_FILENAME),
                    'caminho' => $baseUrl . $f
                ];
            }
        }
    }

    echo json_encode(['templates' => $templates]);
    exit;
}

// ── POST ──────────────────────────────────────
$dados = json_decode(file_get_contents('php://input'), true);
$acao  = $dados['acao'] ?? '';

// ── Criar produto ─────────────────────────────
if ($acao === 'criar') {
    $nome       = trim($dados['nome'] ?? '');
    $cat        = intval($dados['categoria_id'] ?? 0);
    $pVenda     = floatval($dados['preco_venda'] ?? 0);
    $pCusto     = floatval($dados['preco_custo'] ?? 0);
    $qtd        = intval($dados['quantidade'] ?? 0);
    $qtdMin     = intval($dados['estoque_minimo'] ?? 5);
    $codigo     = $dados['codigo_barras'] ?: null;
    $foto       = $dados['foto'] ?: null;

    if (!$nome || !$cat || $pVenda <= 0) {
        echo json_encode(['erro' => 'Dados incompletos.']);
        exit;
    }

    $stmt = $conn->prepare("
        INSERT INTO produtos (nome, codigo_barras, categoria_id, preco_venda, preco_custo, quantidade, estoque_minimo, foto)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->bind_param('ssiiddis', $nome, $codigo, $cat, $pVenda, $pCusto, $qtd, $qtdMin, $foto);

    if ($stmt->execute()) {
        echo json_encode(['sucesso' => true, 'id' => $conn->insert_id]);
    } else {
        echo json_encode(['erro' => 'Erro ao cadastrar produto.']);
    }
    exit;
}

// ── Editar produto ────────────────────────────
if ($acao === 'editar') {
    $id     = intval($dados['id'] ?? 0);
    $nome   = trim($dados['nome'] ?? '');
    $cat    = intval($dados['categoria_id'] ?? 0);
    $pVenda = floatval($dados['preco_venda'] ?? 0);
    $pCusto = floatval($dados['preco_custo'] ?? 0);
    $qtd    = intval($dados['quantidade'] ?? 0);
    $qtdMin = intval($dados['estoque_minimo'] ?? 5);
    $codigo = $dados['codigo_barras'] ?: null;
    $foto   = $dados['foto'] ?: null;

    $stmt = $conn->prepare("
        UPDATE produtos
        SET nome=?, codigo_barras=?, categoria_id=?, preco_venda=?, preco_custo=?,
            quantidade=?, estoque_minimo=?, foto=?
        WHERE id=?
    ");
    $stmt->bind_param('ssiiddiси', $nome, $codigo, $cat, $pVenda, $pCusto, $qtd, $qtdMin, $foto, $id);

    if ($stmt->execute()) {
        echo json_encode(['sucesso' => true]);
    } else {
        echo json_encode(['erro' => 'Erro ao editar produto.']);
    }
    exit;
}

// ── Excluir produto (soft delete) ─────────────
if ($acao === 'excluir') {
    $id   = intval($dados['id'] ?? 0);
    $stmt = $conn->prepare("UPDATE produtos SET ativo = 0 WHERE id = ?");
    $stmt->bind_param('i', $id);
    echo json_encode(['sucesso' => $stmt->execute()]);
    exit;
}

echo json_encode(['erro' => 'Ação inválida.']);
$conn->close();
?>
