import Database from 'better-sqlite3';
import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { ensureCategorySchema, seedDefaultCategories } from './categoryRepository.js';
import { ensureExpenseSchema } from './expenseRepository.js';

export const createDatabase = () => {
  // SQLite 数据库放在 Electron userData 目录，保证开发、打包和不同 Windows 用户之间互不干扰。
  const dataDir = path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const database = new Database(path.join(dataDir, 'keep-accounts.db'));
  // WAL 提升桌面应用读写并发体验，同时保持 SQLite 单文件数据库的部署简单性。
  database.pragma('journal_mode = WAL');
  // 启动时幂等建表和种子分类，兼容首次安装及旧版本升级后的本地数据库。
  ensureExpenseSchema(database);
  ensureCategorySchema(database);
  seedDefaultCategories(database);
  return database;
};
