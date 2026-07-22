export type PaymentMethod = '微信' | '支付宝' | '银行卡' | '现金' | '其他';

/**
 * shared/types 是渲染进程的业务数据契约中心。
 * 这些类型与 preload 暴露的 API 配套使用，帮助 React 组件在编译期约束字段含义。
 * 金额、日期和分类字段虽然在前端有类型约束，但仍必须由主进程在 IPC 边界后重新校验。
 * 修改这些类型时，需要同步检查 electron/shared-types.ts，避免渲染进程和主进程契约漂移。
 */

// 分类类型区分系统内置和用户自建，决定前端操作按钮和后端保护规则。
export type CategoryType = 'default' | 'custom';

// CategoryItem 对应数据库中的一条一级+二级分类组合，用于管理表格和仓储返回值。
export type CategoryItem = {
  id: number;
  name: string;
  subcategory: string;
  type: CategoryType;
  createdAt: string;
  updatedAt: string;
};

export type CategoryInput = {
  // name 是一级分类，subcategory 是二级分类；两者联合唯一，不能单独代表完整分类。
  name: string;
  subcategory: string;
};

export type CategoryDefinition = {
  // CategoryDefinition 是前端下拉使用的聚合结构，一个一级分类包含多个二级分类。
  name: string;
  children: string[];
};

export type Expense = {
  // amount 使用元作为展示单位，数据库同时保存 amount_cents 作为精确统计来源。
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
  // ExpenseInput 是渲染进程提交给主进程的保存载荷，后端仍会再次校验所有字段。
  amount: number;
  date: string;
  category: string;
  subcategory: string;
  note: string;
  paymentMethod: PaymentMethod;
};

export type ExpenseFilters = {
  // month 使用 YYYY-MM 字符串，仓储层会转换为 date LIKE 'YYYY-MM-%' 的参数化查询。
  month?: string;
  category?: string;
  subcategory?: string;
  keyword?: string;
};

export type CategorySummary = {
  // total 使用元作为展示单位，来自仓储层整数分汇总后的反向换算。
  category: string;
  subcategory?: string;
  total: number;
};

export type ExpenseSummary = {
  // 首页统计同时返回总额、笔数和分类拆分，避免前端重复遍历和产生口径差异。
  todayTotal: number;
  monthTotal: number;
  count: number;
  byCategory: CategorySummary[];
  bySubcategory: CategorySummary[];
};
