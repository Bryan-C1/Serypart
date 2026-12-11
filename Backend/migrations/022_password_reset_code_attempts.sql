ALTER TABLE password_reset_tokens
  DROP INDEX uq_password_reset_tokens_hash,
  ADD COLUMN attempts TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER token_hash,
  ADD KEY idx_password_reset_hash (token_hash);
