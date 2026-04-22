-- ============================================
--  BLITZ — Script do Banco de Dados MySQL
--  Execute este arquivo no phpMyAdmin ou
--  MySQL Workbench para criar o banco.
-- ============================================

CREATE DATABASE IF NOT EXISTS blitz_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE blitz_db;

-- ── Tabela: categorias ──────────────────────
CREATE TABLE categorias (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nome       VARCHAR(100) NOT NULL,
  criado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO categorias (nome) VALUES
  ('Cervejas'),
  ('Refrigerantes'),
  ('Destilados'),
  ('Whisky'),
  ('Gin'),
  ('Energéticos'),
  ('Águas'),
  ('Sucos'),
  ('Outros');

-- ── Tabela: usuarios ───────────────────────
CREATE TABLE usuarios (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  usuario     VARCHAR(80)  NOT NULL UNIQUE,
  senha       VARCHAR(255) NOT NULL,   -- armazenada com password_hash()
  tipo        ENUM('admin','funcionario') NOT NULL DEFAULT 'funcionario',
  ativo       TINYINT(1) DEFAULT 1,
  criado_em   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Admin padrão (senha: admin)
INSERT INTO usuarios (nome, usuario, senha, tipo) VALUES
  ('Administrador', 'admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin');
-- NOTA: o hash acima é de 'admin'. Troque a senha após o primeiro acesso.

-- ── Tabela: produtos ──────────────────────
CREATE TABLE produtos (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  nome           VARCHAR(200) NOT NULL,
  codigo_barras  VARCHAR(100) UNIQUE,
  categoria_id   INT NOT NULL,
  preco_venda    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  preco_custo    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  quantidade     INT NOT NULL DEFAULT 0,
  estoque_minimo INT NOT NULL DEFAULT 5,
  foto           VARCHAR(300) DEFAULT NULL,  -- caminho da imagem
  ativo          TINYINT(1) DEFAULT 1,
  criado_em      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (categoria_id) REFERENCES categorias(id)
);

-- ── Tabela: vendas ────────────────────────
CREATE TABLE vendas (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  funcionario_id  INT NOT NULL,
  total           DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  observacao      VARCHAR(500) DEFAULT NULL,
  criado_em       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (funcionario_id) REFERENCES usuarios(id)
);

-- ── Tabela: itens_venda ───────────────────
CREATE TABLE itens_venda (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  venda_id    INT NOT NULL,
  produto_id  INT NOT NULL,
  quantidade  INT NOT NULL,
  preco_unit  DECIMAL(10,2) NOT NULL,
  subtotal    DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (venda_id)   REFERENCES vendas(id),
  FOREIGN KEY (produto_id) REFERENCES produtos(id)
);

-- ── View útil: resumo de vendas por funcionário no dia ──
CREATE OR REPLACE VIEW vw_vendas_hoje AS
SELECT
  u.id            AS funcionario_id,
  u.nome          AS funcionario,
  COUNT(v.id)     AS total_vendas,
  SUM(v.total)    AS valor_total,
  MAX(v.criado_em) AS ultima_venda
FROM usuarios u
LEFT JOIN vendas v
  ON v.funcionario_id = u.id
  AND DATE(v.criado_em) = CURDATE()
WHERE u.tipo = 'funcionario'
  AND u.ativo = 1
GROUP BY u.id, u.nome;
