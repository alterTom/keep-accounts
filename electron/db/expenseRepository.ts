import type Database from 'better-sqlite3';
import { createCategoryRepository } from './categoryRepository.js';
import type { Expense, ExpenseFilters, ExpenseInput, ExpenseSummary, PaymentMethod } from '../shared-types.js';

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

const isValidDateString = (date: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
};

export const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const toAmountCents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);

const fromAmountCents = (amountCents: number) => amountCents / 100;

const getRowAmountCents = (row: Record<string, unknown>) => {
  if (row.amount_cents !== null && row.amount_cents !== undefined) {
    return Number(row.amount_cents);
  }
  return toAmountCents(Number(row.amount));
};

const createExpenseValidator = (database: Database.Database) => {
  const categoryRepository = createCategoryRepository(database);

  return (input: ExpenseInput) => {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error('金额必须大于 0');
    }
    if (toAmountCents(input.amount) <= 0) {
      throw new Error('金额必须大于 0');
    }
    if (!isValidDateString(input.date)) {
      throw new Error('日期格式必须为有效的 YYYY-MM-DD');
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
  amount: fromAmountCents(getRowAmountCents(row)),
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

export const ensureExpenseSchema = (database: Database.Database) => {
  database.exec(`
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      amount_cents INTEGER NOT NULL DEFAULT 0,
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const columns = database.prepare('PRAGMA table_info(expenses)').all() as { name: string }[];
  if (!columns.some((column) => column.name === 'amount_cents')) {
    database.prepare('ALTER TABLE expenses ADD COLUMN amount_cents INTEGER').run();
  }
  database.prepare(`
    UPDATE expenses
    SET amount_cents = CAST(ROUND(amount * 100) AS INTEGER)
    WHERE amount_cents IS NULL OR amount_cents = 0
  `).run();
};

export const createExpenseRepository = (database: Database.Database) => {
  ensureExpenseSchema(database);
  const validateExpenseInput = createExpenseValidator(database);

  return {
    create(input: ExpenseInput) {
      validateExpenseInput(input);
      const now = new Date().toISOString();
      const amountCents = toAmountCents(input.amount);
      const normalizedAmount = fromAmountCents(amountCents);
      const result = database.prepare(`
        INSERT INTO expenses (amount, amount_cents, date, category, subcategory, note, payment_method, created_at, updated_at)
        VALUES (@amount, @amountCents, @date, @category, @subcategory, @note, @paymentMethod, @createdAt, @updatedAt)
      `).run({ ...input, amount: normalizedAmount, amountCents, createdAt: now, updatedAt: now });
      return this.get(Number(result.lastInsertRowid));
    },

    update(id: number, input: ExpenseInput) {
      validateExpenseInput(input);
      const amountCents = toAmountCents(input.amount);
      const normalizedAmount = fromAmountCents(amountCents);
      database.prepare(`
        UPDATE expenses
        SET amount = @amount, amount_cents = @amountCents, date = @date, category = @category, subcategory = @subcategory,
            note = @note, payment_method = @paymentMethod, updated_at = @updatedAt
        WHERE id = @id
      `).run({ ...input, amount: normalizedAmount, amountCents, id, updatedAt: new Date().toISOString() });
      return this.get(id);
    },

    delete(id: number) {
      const result = database.prepare('DELETE FROM expenses WHERE id = ?').run(id);
      if (result.changes === 0) {
        throw new Error('支出记录不存在');
      }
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
      const today = getLocalDateString();
      const sumExpression = 'CAST(COALESCE(SUM(COALESCE(amount_cents, CAST(ROUND(amount * 100) AS INTEGER))), 0) AS INTEGER)';
      const todayTotal = database.prepare(`SELECT ${sumExpression} as total FROM expenses WHERE date = ?`).get(today) as { total: number };
      const monthTotal = database.prepare(`SELECT ${sumExpression} as total, COUNT(*) as count FROM expenses WHERE date LIKE ?`).get(`${month}-%`) as { total: number; count: number };
      const byCategory = database.prepare(`SELECT category, ${sumExpression} as total FROM expenses WHERE date LIKE ? GROUP BY category ORDER BY total DESC`).all(`${month}-%`) as { category: string; total: number }[];
      const bySubcategory = database.prepare(`SELECT category, subcategory, ${sumExpression} as total FROM expenses WHERE date LIKE ? GROUP BY category, subcategory ORDER BY total DESC`).all(`${month}-%`) as { category: string; subcategory: string; total: number }[];

      return {
        todayTotal: fromAmountCents(Number(todayTotal.total)),
        monthTotal: fromAmountCents(Number(monthTotal.total)),
        count: Number(monthTotal.count),
        byCategory: byCategory.map((item) => ({ category: item.category, total: fromAmountCents(Number(item.total)) })),
        bySubcategory: bySubcategory.map((item) => ({ category: item.category, subcategory: item.subcategory, total: fromAmountCents(Number(item.total)) })),
      };
    },
  };
};
