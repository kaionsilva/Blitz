<?php
// ============================================
//  BLITZ — vendas.php (API)
// ============================================

session_start();
header('Content-Type: application/json');
require_once 'conexao.php';

if (!isset($_SESSION['blitz_id'])) {
    echo json_encode(['erro' => 'Não autenticado.']);
    exit;
}

$conn      = conectar();
$funcId    = $_SESSION['blitz_id'];
$acao      = $_GET['acao'] ?? '';

// ── GET: minhas vendas de hoje ────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $acao === 'minhas') {
    $hoje = date('Y-m-d');

    $stmt = $conn->prepare("
        SELECT COUNT(*) as qtd_vendas, COALESCE(SUM(total),0) as valor_total
        FROM vendas
        WHERE funcionario_id = ? AND DATE(criado_em) = ?
    ");
    $stmt->bind_param('is', $funcId, $hoje);
    $stmt->execute();
    $resumo = $stmt->get_result()->fetch_assoc();

    $stmt2 = $conn->prepare("
        SELECT v.id, v.total, v.pagamento, v.criado_em,
               (SELECT COUNT(*) FROM itens_venda WHERE venda_id = v.id) as qtd_itens
        FROM vendas v
        WHERE v.funcionario_id = ? AND DATE(v.criado_em) = ?
        ORDER BY v.criado_em DESC
    ");
    $stmt2->bind_param('is', $funcId, $hoje);
    $stmt2->execute();
    $res    = $stmt2->get_result();
    $vendas = [];
    while ($row = $res->fetch_assoc()) $vendas[] = $row;

    echo json_encode([
        'qtd_vendas'  => $resumo['qtd_vendas'],
        'valor_total' => number_format($resumo['valor_total'], 2, ',', '.'),
        'vendas'      => $vendas
    ]);
    exit;
}

// ── POST: registrar venda ─────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $dados    = json_decode(file_get_contents('php://input'), true);
    $itens    = $dados['itens']    ?? [];
    $total    = floatval($dados['total']    ?? 0);
    $pagamento = $dados['pagamento'] ?? 'dinheiro';

    if (empty($itens) || $total <= 0) {
        echo json_encode(['erro' => 'Dados inválidos.']);
        exit;
    }

    $conn->begin_transaction();
    try {
        // Verifica estoque
        foreach ($itens as $item) {
            $pid = intval($item['produto_id']);
            $qty = intval($item['quantidade']);
            $r   = $conn->query("SELECT quantidade FROM produtos WHERE id = $pid AND ativo = 1");
            $p   = $r->fetch_assoc();
            if (!$p || $p['quantidade'] < $qty) {
                throw new Exception("Estoque insuficiente para um dos produtos.");
            }
        }

        // Insere venda
        $stmt = $conn->prepare("INSERT INTO vendas (funcionario_id, total, pagamento) VALUES (?, ?, ?)");
        $stmt->bind_param('ids', $funcId, $total, $pagamento);
        $stmt->execute();
        $vendaId = $conn->insert_id;

        // Insere itens e baixa estoque
        foreach ($itens as $item) {
            $pid   = intval($item['produto_id']);
            $qty   = intval($item['quantidade']);
            $preco = floatval($item['preco_unit']);
            $sub   = $preco * $qty;

            $stmt2 = $conn->prepare("INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unit, subtotal) VALUES (?,?,?,?,?)");
            $stmt2->bind_param('iiidd', $vendaId, $pid, $qty, $preco, $sub);
            $stmt2->execute();

            $conn->query("UPDATE produtos SET quantidade = quantidade - $qty WHERE id = $pid");
        }

        $conn->commit();
        echo json_encode(['sucesso' => true, 'venda_id' => $vendaId]);

    } catch (Exception $e) {
        $conn->rollback();
        echo json_encode(['erro' => $e->getMessage()]);
    }
    exit;
}

echo json_encode(['erro' => 'Método inválido.']);
$conn->close();
?>
