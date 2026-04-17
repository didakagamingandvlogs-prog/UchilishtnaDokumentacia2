-- ==========================================
-- ТАБЛИЦИ
-- ==========================================

-- Таблица за потребители
CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL UNIQUE,
  password   TEXT    NOT NULL,
  role       TEXT    NOT NULL DEFAULT 'user',
  avatar     TEXT,
  createdAt  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Таблица за категории
CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT    NOT NULL UNIQUE
);

-- Таблица за документи
CREATE TABLE IF NOT EXISTS documents (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  title     TEXT    NOT NULL,
  category  TEXT    NOT NULL,
  date      TEXT    NOT NULL,
  author    TEXT    NOT NULL,
  userId    INTEGER NOT NULL,
  fileName  TEXT    NOT NULL,
  fileSize  INTEGER NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);