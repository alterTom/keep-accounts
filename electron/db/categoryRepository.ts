import type Database from 'better-sqlite3';
import { defaultCategories } from '../categories.js';
import type { CategoryInput, CategoryItem, CategoryType } from '../shared-types.js';

/**
 * 分类仓储负责默认分类种子数据、自建分类维护和分类引用保护。
 * 分类名称直接存入支出流水，因此修改或删除分类时必须检查历史流水是否已经引用。
 * 默认分类代表产品内置语义，只能补齐和读取，不能被用户修改或删除。
 * 所有数据库写入都经过 trim、必填校验和唯一约束，避免出现难以辨认的重复分类。
 */

const trimInput = (input: CategoryInput): CategoryInput => ({
  // 分类名称去除首尾空白后再校验和入库，避免“餐饮”和“餐饮 ”形成难以识别的重复分类。
  name: input.name.trim(),
  subcategory: input.subcategory.trim(),
});

// 分类只校验业务必填项；唯一性、默认分类保护和占用保护依赖数据库状态判断。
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

/**
 * 初始化分类表。
 * UNIQUE(name, subcategory) 是业务约束的一部分，不依赖前端去重，防止 IPC 或并发调用写入重复项。
 */
export const ensureCategorySchema = (database: Database.Database) => {
  // name + subcategory 唯一约束保证同一二级分类不会重复显示，也防止并发创建绕过前端判断。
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

/**
 * 补齐内置默认分类。
 * 该函数可以反复执行：已有分类会被忽略，新版本新增的默认分类可以自动补入。
 */
export const seedDefaultCategories = (database: Database.Database) => {
  const now = new Date().toISOString();
  // 默认分类使用 INSERT OR IGNORE，允许每次启动幂等补齐，不覆盖用户已存在的数据。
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

/**
 * 创建分类仓储。
 * 初始化时先确保 schema 和默认分类存在，使调用方不需要关心数据库是否首次创建。
 */
export const createCategoryRepository = (database: Database.Database) => {
  ensureCategorySchema(database);
  seedDefaultCategories(database);

  const get = (id: number) => {
    // 所有修改和删除先读取现有分类，统一处理不存在、默认分类和占用状态。
    const row = database.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      throw new Error('分类不存在');
    }
    return mapCategory(row);
  };

  return {
    /**
     * 列出所有分类。
     * 默认分类先展示，自建分类后展示，避免用户管理界面中内置分类和自建分类混杂。
     */
    list() {
      // 默认分类优先展示，自建分类排在后面，保持用户首次打开时的分类顺序稳定。
      const rows = database.prepare(`
        SELECT * FROM categories
        ORDER BY CASE type WHEN 'default' THEN 0 ELSE 1 END, name, id
      `).all() as Record<string, unknown>[];
      return rows.map(mapCategory);
    },

    /**
     * 新增用户自建分类。
     * 重复分类依赖数据库唯一约束兜底，再转换成中文业务错误返回给前端。
     */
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

    /**
     * 修改用户自建分类。
     * 若该分类已被支出流水引用，则拒绝修改，避免历史账单的分类含义被重写。
     */
    update(id: number, input: CategoryInput) {
      const existing = get(id);
      if (existing.type === 'default') {
        throw new Error('默认分类不可修改');
      }
      const nextInput = trimInput(input);
      validateCategoryInput(nextInput);
      // 已有关联记账数据时禁止改分类名称，避免历史流水的一级/二级分类语义被悄悄改写。
      const usage = database.prepare(`
        SELECT COUNT(*) AS count FROM expenses WHERE category = ? AND subcategory = ?
      `).get(existing.name, existing.subcategory) as { count: number };
      if (Number(usage.count) > 0) {
        throw new Error('该分类下已有记账数据，不可修改');
      }
      try {
        database.prepare(`
          UPDATE categories
          SET name = @name, subcategory = @subcategory, updated_at = @updatedAt
          WHERE id = @id
        `).run({ ...nextInput, id, updatedAt: new Date().toISOString() });
        return get(id);
      } catch (error) {
        if (error instanceof Error && error.message.includes('UNIQUE')) {
          throw new Error('分类已存在');
        }
        throw error;
      }
    },

    /**
     * 删除用户自建分类。
     * 删除前必须确认没有支出流水引用，保证统计和筛选不会出现孤儿分类。
     */
    delete(id: number) {
      const existing = get(id);
      if (existing.type === 'default') {
        throw new Error('默认分类不可删除');
      }
      // 删除前检查历史流水引用，避免列表和统计中出现找不到分类定义的孤儿数据。
      const usage = database.prepare(`
        SELECT COUNT(*) AS count FROM expenses WHERE category = ? AND subcategory = ?
      `).get(existing.name, existing.subcategory) as { count: number };
      if (Number(usage.count) > 0) {
        throw new Error('该分类下已有记账数据，不可删除');
      }
      database.prepare('DELETE FROM categories WHERE id = ?').run(id);
      return true;
    },

    /**
     * 校验一级分类和二级分类是否为当前数据库中的合法组合。
     * 支出仓储调用该函数，从而同时支持默认分类和用户自建分类。
     */
    isValidPair(category: string, subcategory: string) {
      // 支出保存时按当前数据库分类校验，支持用户自建分类，不局限于内置默认分类。
      const row = database.prepare(`
        SELECT 1 FROM categories WHERE name = ? AND subcategory = ? LIMIT 1
      `).get(category, subcategory);
      return Boolean(row);
    },
  };
};
