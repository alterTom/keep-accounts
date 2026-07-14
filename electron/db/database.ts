import Database from 'better-sqlite3';
import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { ensureCategorySchema, seedDefaultCategories } from './categoryRepository.js';
import { ensureExpenseSchema } from './expenseRepository.js';

export const createDatabase = () => {
  const dataDir = path.join(app.getPath('userData'), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const database = new Database(path.join(dataDir, 'keep-accounts.db'));
  database.pragma('journal_mode = WAL');
  ensureExpenseSchema(database);
  ensureCategorySchema(database);
  seedDefaultCategories(database);
  return database;
};
