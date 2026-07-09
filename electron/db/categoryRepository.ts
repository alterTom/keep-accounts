import type Database from 'better-sqlite3';
import { defaultCategories } from '../categories.js';
import type { CategoryInput, CategoryItem, CategoryType } from '../shared-types.js';

const trimInput = (input: CategoryInput): CategoryInput => ({
  name: input.name.trim(),
  subcategory: input.subcategory.trim(),
});

const validateCategoryInput = (input: CategoryInput) => {
  if (!input.name) {
    throw new Error('请输入一级分类');
  }
  if (!input.subcategory) {
    throw new Error('请输入二级分类');
  }
};

const mapCategory = (row: Record<string, unknown>): CategoryItem => ({
  id: Number(row.id),
  name: String(row.name),
  subcategory: String(row.subcategory),
  type: row.type as CategoryType,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

export const ensureCategorySchema = (database: Database.Database) => {
  database.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('default', 'custom')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(name, subcategory)
    );
  `);
};

export const seedDefaultCategories = (database: Database.Database) => {
  const now = new Date().toISOString();
  const insert = database.prepare(`
    INSERT OR IGNORE INTO categories (name, subcategory, type, created_at, updated_at)
    VALUES (?, ?, 'default', ?, ?)
  `);
  const transaction = database.transaction(() => {
    for (const category of defaultCategories) {
      for (const subcategory of category.children) {
        insert.run(category.name, subcategory, now, now);
      }
    }
  });
  transaction();
};

export const createCategoryRepository = (database: Database.Database) => {
  ensureCategorySchema(database);
  seedDefaultCategories(database);

  const get = (id: number) => {
    const row = database.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      throw new Error('分类不存在');
    }
    return mapCategory(row);
  };

  return {
    list() {
      const rows = database.prepare(`
        SELECT * FROM categories
        ORDER BY CASE type WHEN 'default' THEN 0 ELSE 1 END, name, id
      `).all() as Record<string, unknown>[];
      return rows.map(mapCategory);
    },

    create(input: CategoryInput) {
      const nextInput = trimInput(input);
      validateCategoryInput(nextInput);
      const now = new Date().toISOString();
      try {
        const result = database.prepare(`
          INSERT INTO categories (name, subcategory, type, created_at, updated_at)
          VALUES (@name, @subcategory, 'custom', @createdAt, @updatedAt)
        `).run({ ...nextInput, createdAt: now, updatedAt: now });
        return get(Number(result.lastInsertRowid));
      } catch (error) {
        if (error instanceof Error && error.message.includes('UNIQUE')) {
          throw new Error('分类已存在');
        }
        throw error;
      }
    },

    update(id: number, input: CategoryInput) {
      const existing = get(id);
      if (existing.type === 'default') {
        throw new Error('默认分类不可修改');
      }
      const nextInput = trimInput(input);
      validateCategoryInput(nextInput);
      try {
        const updateTransaction = database.transaction(() => {
          database.prepare(`
            UPDATE categories
            SET name = @name, subcategory = @subcategory, updated_at = @updatedAt
            WHERE id = @id
          `).run({ ...nextInput, id, updatedAt: new Date().toISOString() });
          database.prepare(`
            UPDATE expenses
            SET category = @name, subcategory = @subcategory, updated_at = @updatedAt
            WHERE category = @oldName AND subcategory = @oldSubcategory
          `).run({
            name: nextInput.name,
            subcategory: nextInput.subcategory,
            oldName: existing.name,
            oldSubcategory: existing.subcategory,
            updatedAt: new Date().toISOString(),
          });
        });
        updateTransaction();
        return get(id);
      } catch (error) {
        if (error instanceof Error && error.message.includes('UNIQUE')) {
          throw new Error('分类已存在');
        }
        throw error;
      }
    },

    delete(id: number) {
      const existing = get(id);
      if (existing.type === 'default') {
        throw new Error('默认分类不可删除');
      }
      const usage = database.prepare(`
        SELECT COUNT(*) AS count FROM expenses WHERE category = ? AND subcategory = ?
      `).get(existing.name, existing.subcategory) as { count: number };
      if (Number(usage.count) > 0) {
        throw new Error('该分类下已有记账数据，不可删除');
      }
      database.prepare('DELETE FROM categories WHERE id = ?').run(id);
      return true;
    },

    isValidPair(category: string, subcategory: string) {
      const row = database.prepare(`
        SELECT 1 FROM categories WHERE name = ? AND subcategory = ? LIMIT 1
      `).get(category, subcategory);
      return Boolean(row);
    },
  };
};
