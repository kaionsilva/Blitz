<?php
// ============================================
//  BLITZ — dashboard_dados.php (API)
//  Retorna dados para o dashboard do Admin
//  Coloque em: Blitz/MAIN/php/dashboard_dados.php
// ============================================

session_start();
header('Content-Type: application/json');
require_once 'conexao.php';

// Proteção: só admin acessa
if (!isset($_SESSION['blitz_tipo']) || $_SESSION['blitz_tipo'] !== 'admin') {
    echo json_encode(['erro' => 'Acesso negado.']);
    exit;
}

$conn = conectar();

// ── Filtros recebidos ──
$data_inicio    = $_GET['data_inicio']    ?? date('Y-m-d');
$data_fim       = $_GET['data_fim']       ?? date('Y-m-d');
$funcionario_id = $_GET['funcionario_id'] ?? null;

// ── 1. Total de produtos cadastrados ──
$r = $conn->query("SELECT COUNT(*) as total FROM produtos WHERE ativo = 1");
$total_produtos = $r->fetch_assoc()['total'];

// ── 2. Produtos com estoque baixo ──
$r = $conn->query("SELECT COUNT(*) as total FROM produtos WHERE quantidade <= estoque_minimo AND ativo = 1");
$estoque_baixo = $r->fetch_assoc()['total'];

// ── 3. Total de vendas no período + filtro de funcionário ──
$where_func = $funcionario_id ? "AND v.funcionario_id = $funcionario_id" : "";
$sql_vendas = "
  SELECT COUNT(v.id) as qtd_vendas, COALESCE(SUM(v.total), 0) as valor_total
  FROM vendas v
  WHERE DATE(v.criado_em) BETWEEN '$data_inicio' AND '$data_fim'
  $where_func
";
$r = $conn->query($sql_vendas);
$dados_vendas = $r->fetch_assoc();

// ── 4. Vendas por funcionário (hoje) ──
$sql_func = "
  SELECT
    u.id,
    u.nome,
    COUNT(v.id) as qtd_vendas,
    COALESCE(SUM(v.total), 0) as valor_total,
    MAX(v.criado_em) as ultima_venda
  FROM usuarios u
  LEFT JOIN vendas v
    ON v.funcionario_id = u.id
    AND DATE(v.criado_em) BETWEEN '$data_inicio' AND '$data_fim'
    $where_func
  WHERE u.tipo = 'funcionario' AND u.ativo = 1
  GROUP BY u.id, u.nome
  ORDER BY valor_total DESC
";
$r = $conn->query($sql_func);
$funcionarios = [];
while ($row = $r->fetch_assoc()) {
    $funcionarios[] = $row;
}

// ── 5. Últimas 10 vendas ──
$sql_ultimas = "
  SELECT v.id, u.nome as funcionario, v.total, v.criado_em
  FROM vendas v
  JOIN usuarios u ON u.id = v.funcionario_id
  WHERE DATE(v.criado_em) BETWEEN '$data_inicio' AND '$data_fim'
  $where_func
  ORDER BY v.criado_em DESC
  LIMIT 10
";
$r = $conn->query($sql_ultimas);
$ultimas_vendas = [];
while ($row = $r->fetch_assoc()) {
    $ultimas_vendas[] = $row;
}

// ── 6. Lista de funcionários para o filtro ──
$r = $conn->query("SELECT id, nome FROM usuarios WHERE tipo='funcionario' AND ativo=1 ORDER BY nome");
$lista_funcionarios = [];
while ($row = $r->fetch_assoc()) {
    $lista_funcionarios[] = $row;
}

$conn->close();

echo json_encode([
    'total_produtos'    => $total_produtos,
    'estoque_baixo'     => $estoque_baixo,
    'qtd_vendas'        => $dados_vendas['qtd_vendas'],
    'valor_total'       => number_format($dados_vendas['valor_total'], 2, ',', '.'),
    'funcionarios'      => $funcionarios,
    'ultimas_vendas'    => $ultimas_vendas,
    'lista_funcionarios'=> $lista_funcionarios,
]);
?>
