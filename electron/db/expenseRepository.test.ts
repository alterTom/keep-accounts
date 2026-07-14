import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createExpenseRepository, getLocalDateString } from './expenseRepository';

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

const validExpense = {
  amount: 12.5,
  date: '2026-07-08',
  category: '餐饮',
  subcategory: '午餐',
  note: '',
  paymentMethod: '微信' as const,
};

describe('支出仓储', () => {
  beforeEach(() => {
    database = new Database(':memory:');
    createSchema();
  });

  afterEach(() => {
    database.close();
  });

  it('按分存储和汇总金额，避免 0.1 + 0.2 浮点误差', () => {
    const repository = createExpenseRepository(database);

    repository.create({ ...validExpense, amount: 0.1 });
    repository.create({ ...validExpense, amount: 0.2 });

    expect(repository.list().map((expense) => expense.amount)).toEqual([0.2, 0.1]);
    expect(repository.summary('2026-07').monthTotal).toBe(0.3);
  });

  it('拒绝不存在的日历日期', () => {
    const repository = createExpenseRepository(database);

    expect(() => repository.create({ ...validExpense, date: '2026-99-99' })).toThrow('日期格式必须为有效的 YYYY-MM-DD');
  });

  it('删除不存在的支出记录时抛出错误', () => {
    const repository = createExpenseRepository(database);

    expect(() => repository.delete(999)).toThrow('支出记录不存在');
  });

  it('今日统计使用本地日期而不是 UTC 日期', () => {
    expect(getLocalDateString(new Date(2026, 6, 14, 0, 30))).toBe('2026-07-14');
  });
});
