export type PaymentMethod = '微信' | '支付宝' | '银行卡' | '现金' | '其他';

/**
 * shared-types 是 Electron 主进程的 IPC 数据契约中心。
 * 主进程不能信任渲染进程传入的数据，即使这些数据在 TypeScript 层已经满足 ExpenseInput。
 * 仓储层会把这些类型进一步落到数据库约束、金额换算和分类合法性校验上。
 * 修改这里时，需要同步检查 src/shared/types.ts，保持前后端通信协议一致。
 */

// 分类类型驱动主进程的默认分类保护规则，自建分类才允许修改和删除。
export type CategoryType = 'default' | 'custom';

// 主进程返回给渲染进程的分类行，直接对应 SQLite categories 表中的一级+二级组合。
export type CategoryItem = {
  id: number;
  name: string;
  subcategory: string;
  type: CategoryType;
  createdAt: string;
  updatedAt: string;
};

export type CategoryInput = {
  // name 和 subcategory 必须作为一个组合校验唯一性，避免只按一级分类误判重复。
  name: string;
  subcategory: string;
};

export type CategoryDefinition = {
  // 聚合分类结构用于初始化默认分类和生成前端级联选项。
  name: string;
  children: string[];
};

export type Expense = {
  // amount 使用元作为 API 展示单位，仓储内部用 amount_cents 保证统计精度。
  id: number;
  amount: number;
  date: string;
  category: string;
  subcategory: string;
  note: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
  updatedAt: string;
};

export type ExpenseInput = {
  // ExpenseInput 来自 IPC 边界，仓储保存前必须重新校验金额、日期、分类和支付方式。
  amount: number;
  date: string;
  category: string;
  subcategory: string;
  note: string;
  paymentMethod: PaymentMethod;
};

export type ExpenseFilters = {
  // month 使用 YYYY-MM；仓储会构造参数化 LIKE 查询，避免前端直接提供 SQL 片段。
  month?: string;
  category?: string;
  subcategory?: string;
  keyword?: string;
};

export type CategorySummary = {
  // total 统一使用元，避免渲染进程了解数据库的整数分实现细节。
  category: string;
  subcategory?: string;
  total: number;
};

export type ExpenseSummary = {
  // 汇总结果由主进程一次性计算，确保首页卡片和分类列表使用同一统计口径。
  todayTotal: number;
  monthTotal: number;
  count: number;
  byCategory: CategorySummary[];
  bySubcategory: CategorySummary[];
};
