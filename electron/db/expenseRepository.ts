import type Database from 'better-sqlite3';
import { createCategoryRepository } from './categoryRepository.js';
import type { Expense, ExpenseFilters, ExpenseInput, ExpenseSummary, PaymentMethod } from '../shared-types.js';

/**
 * 支出仓储负责所有支出流水的持久化和统计口径。
 * 这里是账务数据的最终一致性边界，不能依赖前端表单校验作为唯一保护。
 * 所有金额在入库前都会换算为整数分，避免浮点误差影响本月汇总和分类统计。
 * 所有 SQL 都通过固定语句片段和参数绑定完成，用户输入不得拼接为 SQL 语法。
 * 该模块还承担旧数据库迁移，保证已有 amount REAL 记录可以平滑迁移到 amount_cents。
 */

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

// 只接受真实存在的 YYYY-MM-DD 日期，避免 SQLite 里保存 2026-99-99 这类格式正确但无效的交易日期。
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
  // 今日统计按用户本地日历日计算，而不是 UTC 日期，符合个人记账的日常使用习惯。
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// 金额持久化使用“分”作为整数来源，避免 0.1 + 0.2 这类浮点误差污染汇总报表。
const toAmountCents = (amount: number) => Math.round((amount + Number.EPSILON) * 100);

const fromAmountCents = (amountCents: number) => amountCents / 100;

// 兼容旧数据库中只有 REAL amount 的记录，读取时即时换算为分，迁移完成后优先使用 amount_cents。
const getRowAmountCents = (row: Record<string, unknown>) => {
  if (row.amount_cents !== null && row.amount_cents !== undefined) {
    return Number(row.amount_cents);
  }
  return toAmountCents(Number(row.amount));
};

const createExpenseValidator = (database: Database.Database) => {
  // 分类合法性依赖当前数据库中的默认分类和用户自建分类，不能只校验前端静态分类列表。
  const categoryRepository = createCategoryRepository(database);

  return (input: ExpenseInput) => {
    // 表单层和仓储层都校验金额，保证绕过 UI 的 IPC 调用也不能写入非法账务数据。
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

/**
 * 将 SQLite 原始行映射为渲染进程使用的 Expense。
 * 映射时统一处理旧字段和新字段，外部调用者无需知道数据库迁移细节。
 * payment_method 只在经过保存校验后写入，读取时按业务枚举恢复为 PaymentMethod。
 */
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
  // WHERE 子句只由固定白名单片段组成，所有用户输入都放入 better-sqlite3 参数，避免 SQL 注入。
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

/**
 * 确保支出表结构存在并补齐金额分字段。
 * 迁移逻辑必须幂等，因为应用每次启动、测试内存库初始化和未来版本升级都会调用它。
 * 回填 amount_cents 时只修复空值或旧默认值，避免覆盖已经按整数分写入的新记录。
 */
export const ensureExpenseSchema = (database: Database.Database) => {
  // 建表语句保持幂等，便于首次启动、测试内存库和版本升级路径复用同一初始化逻辑。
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
    // 旧版本数据库可能没有 amount_cents，新增列后再用历史 REAL 金额回填整数分。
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
    /**
     * 新增支出记录。
     * 入参来自 IPC 边界，保存前必须重新校验金额、日期、分类和支付方式。
     * 返回值通过 get 再读取一次，确保调用方拿到的是数据库真实落库后的记录。
     */
    create(input: ExpenseInput) {
      validateExpenseInput(input);
      const now = new Date().toISOString();
      const amountCents = toAmountCents(input.amount);
      // amount 继续保存标准两位金额用于兼容旧查询，amount_cents 作为统计和展示的准确来源。
      const normalizedAmount = fromAmountCents(amountCents);
      const result = database.prepare(`
        INSERT INTO expenses (amount, amount_cents, date, category, subcategory, note, payment_method, created_at, updated_at)
        VALUES (@amount, @amountCents, @date, @category, @subcategory, @note, @paymentMethod, @createdAt, @updatedAt)
      `).run({ ...input, amount: normalizedAmount, amountCents, createdAt: now, updatedAt: now });
      return this.get(Number(result.lastInsertRowid));
    },

    /**
     * 更新已有支出记录。
     * 先复用新增校验，保证编辑不会把非法分类、日期或金额写回数据库。
     * 更新后通过 get 校验记录仍然存在，并返回数据库中的最新状态。
     */
    update(id: number, input: ExpenseInput) {
      validateExpenseInput(input);
      const amountCents = toAmountCents(input.amount);
      // 更新时同步写入两种金额字段，避免旧记录和新记录在汇总时出现语义分叉。
      const normalizedAmount = fromAmountCents(amountCents);
      database.prepare(`
        UPDATE expenses
        SET amount = @amount, amount_cents = @amountCents, date = @date, category = @category, subcategory = @subcategory,
            note = @note, payment_method = @paymentMethod, updated_at = @updatedAt
        WHERE id = @id
      `).run({ ...input, amount: normalizedAmount, amountCents, id, updatedAt: new Date().toISOString() });
      return this.get(id);
    },

    /**
     * 删除支出记录。
     * changes 为 0 说明 id 不存在，需要抛出业务错误让前端给用户明确反馈。
     */
    delete(id: number) {
      const result = database.prepare('DELETE FROM expenses WHERE id = ?').run(id);
      if (result.changes === 0) {
        throw new Error('支出记录不存在');
      }
      return true;
    },

    /**
     * 按 id 查询单条支出。
     * 这里集中处理“记录不存在”的错误，避免 create/update/delete 各自写重复判断。
     */
    get(id: number) {
      const row = database.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as Record<string, unknown> | undefined;
      if (!row) {
        throw new Error('支出记录不存在');
      }
      return mapExpense(row);
    },

    /**
     * 按筛选条件列出支出。
     * buildWhere 负责把可选筛选条件转换成安全 SQL 片段和参数，列表层只负责排序和映射。
     */
    list(filters: ExpenseFilters = {}) {
      const { where, params } = buildWhere(filters);
      // 列表排序先按交易日期倒序，再按 id 倒序，使同一天新增记录稳定排在前面。
      const rows = database.prepare(`SELECT * FROM expenses ${where} ORDER BY date DESC, id DESC`).all(params) as Record<string, unknown>[];
      return rows.map(mapExpense);
    },

    /**
     * 生成首页统计。
     * 今日、本月、一级分类和二级分类统计都使用同一 sumExpression，避免不同卡片间口径不一致。
     * 返回值全部转换回“元”，让渲染进程只处理展示格式，不接触数据库内部的整数分字段。
     */
    summary(month: string): ExpenseSummary {
      const today = getLocalDateString();
      // 汇总表达式优先使用整数分，并回退旧 amount 字段，保证迁移前后的报表口径一致。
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
