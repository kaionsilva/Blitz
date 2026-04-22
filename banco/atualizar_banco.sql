-- ============================================
--  BLITZ — atualizar_banco.sql
--  Execute este script no phpMyAdmin para
--  atualizar o banco com as novas colunas
-- ============================================

USE blitz_db;

-- Adiciona coluna de pagamento na tabela vendas
ALTER TABLE vendas
  ADD COLUMN IF NOT EXISTS pagamento ENUM('dinheiro','cartao','pix') NOT NULL DEFAULT 'dinheiro'
  AFTER total;
