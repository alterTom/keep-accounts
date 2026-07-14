import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCategoryRepository } from './categoryRepository';

let database: Database.Database;

const createSchema = () => {
  database.exec(`
    CREATE TABLE expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      amount_cents INTEGER,
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
};

const createExpense = (category: string, subcategory: string) => {
  return database.prepare(`
    INSERT INTO expenses (amount, amount_cents, date, category, subcategory, note, payment_method, created_at, updated_at)
    VALUES (12, 1200, '2026-07-08', ?, ?, '', '微信', '2026-07-08T00:00:00.000Z', '2026-07-08T00:00:00.000Z')
  `).run(category, subcategory).lastInsertRowid;
};

const getExpenseCategory = (id: number | bigint) => {
  return database.prepare('SELECT category, subcategory FROM expenses WHERE id = ?').get(id) as { category: string; subcategory: string };
};

describe('分类仓储', () => {
  beforeEach(() => {
    database = new Database(':memory:');
    createSchema();
  });

  afterEach(() => {
    database.close();
  });

  it('将现有分类初始化为默认分类', () => {
    const repository = createCategoryRepository(database);

    const categories = repository.list();

    expect(categories.length).toBeGreaterThan(0);
    expect(categories).toContainEqual(expect.objectContaining({ name: '餐饮', subcategory: '午餐', type: 'default' }));
    expect(repository.isValidPair('餐饮', '午餐')).toBe(true);
  });

  it('支持新增和修改未关联记账数据的用户自建分类', () => {
    const repository = createCategoryRepository(database);

    const created = repository.create({ name: '投资', subcategory: '基金' });
    const updated = repository.update(created.id, { name: '理财', subcategory: '基金定投' });

    expect(created.type).toBe('custom');
    expect(updated).toMatchObject({ id: created.id, name: '理财', subcategory: '基金定投', type: 'custom' });
    expect(repository.isValidPair('理财', '基金定投')).toBe(true);
  });

  it('分类下已有记账数据时不可修改，避免改变历史流水语义', () => {
    const repository = createCategoryRepository(database);
    const created = repository.create({ name: '投资', subcategory: '基金' });
    const expenseId = createExpense('投资', '基金');

    expect(() => repository.update(created.id, { name: '理财', subcategory: '基金定投' })).toThrow('该分类下已有记账数据，不可修改');

    expect(getExpenseCategory(expenseId)).toEqual({ category: '投资', subcategory: '基金' });
  });

  it('默认分类不可修改或删除', () => {
    const repository = createCategoryRepository(database);
    const defaultCategory = repository.list().find((item) => item.name === '餐饮' && item.subcategory === '午餐');

    expect(defaultCategory).toBeDefined();
    expect(() => repository.update(defaultCategory!.id, { name: '餐食', subcategory: '午饭' })).toThrow('默认分类不可修改');
    expect(() => repository.delete(defaultCategory!.id)).toThrow('默认分类不可删除');
  });

  it('分类下已有记账数据时不可删除', () => {
    const repository = createCategoryRepository(database);
    const category = repository.create({ name: '宠物护理', subcategory: '洗护' });
    createExpense('宠物护理', '洗护');

    expect(() => repository.delete(category.id)).toThrow('该分类下已有记账数据，不可删除');
    expect(repository.isValidPair('宠物护理', '洗护')).toBe(true);
  });
});
