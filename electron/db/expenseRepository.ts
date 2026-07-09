import type Database from 'better-sqlite3';
import { createCategoryRepository } from './categoryRepository.js';
import type { Expense, ExpenseFilters, ExpenseInput, ExpenseSummary, PaymentMethod } from '../shared-types.js';

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

const createExpenseValidator = (database: Database.Database) => {
  const categoryRepository = createCategoryRepository(database);

  return (input: ExpenseInput) => {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error('金额必须大于 0');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
      throw new Error('日期格式必须为 YYYY-MM-DD');
    }
    if (!categoryRepository.isValidPair(input.category, input.subcategory)) {
      throw new Error('一级分类和二级分类不匹配');
    }
    if (!paymentMethods.includes(input.paymentMethod)) {
      throw new Error('支付方式不正确');
    }
  };
};

const mapExpense = (row: Record<string, unknown>): Expense => ({
  id: Number(row.id),
  amount: Number(row.amount),
  date: String(row.date),
  category: String(row.category),
  subcategory: String(row.subcategory),
  note: String(row.note ?? ''),
  paymentMethod: row.payment_method as PaymentMethod,
  createdAt: String(row.created_at),
  updatedAt: String(row.updated_at),
});

const buildWhere = (filters: ExpenseFilters) => {
  const clauses: string[] = [];
  const params: Record<string, string> = {};

  if (filters.month) {
    clauses.push('date LIKE @month');
    params.month = `${filters.month}-%`;
  }
  if (filters.category) {
    clauses.push('category = @category');
    params.category = filters.category;
  }
  if (filters.subcategory) {
    clauses.push('subcategory = @subcategory');
    params.subcategory = filters.subcategory;
  }
  if (filters.keyword) {
    clauses.push('note LIKE @keyword');
    params.keyword = `%${filters.keyword}%`;
  }

  return {
    where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
};

export const createExpenseRepository = (database: Database.Database) => {
  const validateExpenseInput = createExpenseValidator(database);

  return {
    create(input: ExpenseInput) {
      validateExpenseInput(input);
      const now = new Date().toISOString();
      const result = database.prepare(`
        INSERT INTO expenses (amount, date, category, subcategory, note, payment_method, created_at, updated_at)
        VALUES (@amount, @date, @category, @subcategory, @note, @paymentMethod, @createdAt, @updatedAt)
      `).run({ ...input, createdAt: now, updatedAt: now });
      return this.get(Number(result.lastInsertRowid));
    },

    update(id: number, input: ExpenseInput) {
      validateExpenseInput(input);
      database.prepare(`
        UPDATE expenses
        SET amount = @amount, date = @date, category = @category, subcategory = @subcategory,
            note = @note, payment_method = @paymentMethod, updated_at = @updatedAt
        WHERE id = @id
      `).run({ ...input, id, updatedAt: new Date().toISOString() });
      return this.get(id);
    },

    delete(id: number) {
      database.prepare('DELETE FROM expenses WHERE id = ?').run(id);
      return true;
    },

    get(id: number) {
      const row = database.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Record<string, unknown> | undefined;
      if (!row) {
        throw new Error('支出记录不存在');
      }
      return mapExpense(row);
    },

    list(filters: ExpenseFilters = {}) {
      const { where, params } = buildWhere(filters);
      const rows = database.prepare(`SELECT * FROM expenses ${where} ORDER BY date DESC, id DESC`).all(params) as Record<string, unknown>[];
      return rows.map(mapExpense);
    },

    summary(month: string): ExpenseSummary {
      const today = new Date().toISOString().slice(0, 10);
      const todayTotal = database.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = ?').get(today) as { total: number };
      const monthTotal = database.prepare('SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as count FROM expenses WHERE date LIKE ?').get(`${month}-%`) as { total: number; count: number };
      const byCategory = database.prepare('SELECT category, COALESCE(SUM(amount), 0) as total FROM expenses WHERE date LIKE ? GROUP BY category ORDER BY total DESC').all(`${month}-%`) as { category: string; total: number }[];
      const bySubcategory = database.prepare('SELECT category, subcategory, COALESCE(SUM(amount), 0) as total FROM expenses WHERE date LIKE ? GROUP BY category, subcategory ORDER BY total DESC').all(`${month}-%`) as { category: string; subcategory: string; total: number }[];

      return {
        todayTotal: Number(todayTotal.total),
        monthTotal: Number(monthTotal.total),
        count: Number(monthTotal.count),
        byCategory: byCategory.map((item) => ({ category: item.category, total: Number(item.total) })),
        bySubcategory: bySubcategory.map((item) => ({ category: item.category, subcategory: item.subcategory, total: Number(item.total) })),
      };
    },
  };
};
