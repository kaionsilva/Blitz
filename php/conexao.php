<?php
// ============================================
//  BLITZ — conexao.php
//  Arquivo de conexão com o banco MySQL
//  Coloque em: Blitz/MAIN/php/conexao.php
// ============================================

define('DB_HOST', 'localhost');
define('DB_USER', 'root');       // ← troque pelo seu usuário MySQL
define('DB_PASS', '');           // ← troque pela sua senha MySQL
define('DB_NAME', 'blitz_db');

function conectar() {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    $conn->set_charset('utf8mb4');

    if ($conn->connect_error) {
        http_response_code(500);
        die(json_encode(['erro' => 'Falha na conexão com o banco de dados.']));
    }
    return $conn;
}
?>
