CREATE TABLE IF NOT EXISTS accounts (
  username_ciphertext TEXT NOT NULL,
  email_ciphertext TEXT NOT NULL,
  username_index CHAR(64) NOT NULL UNIQUE,
  email_index CHAR(64) NOT NULL UNIQUE
);

REVOKE ALL ON TABLE accounts FROM PUBLIC;
