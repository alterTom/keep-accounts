export type PaymentMethod = '微信' | '支付宝' | '银行卡' | '现金' | '其他';

export type CategoryType = 'default' | 'custom';

export type CategoryItem = {
  id: number;
  name: string;
  subcategory: string;
  type: CategoryType;
  createdAt: string;
  updatedAt: string;
};

export type CategoryInput = {
  name: string;
  subcategory: string;
};

export type CategoryDefinition = {
  name: string;
  children: string[];
};

export type Expense = {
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
  amount: number;
  date: string;
  category: string;
  subcategory: string;
  note: string;
  paymentMethod: PaymentMethod;
};

export type ExpenseFilters = {
  month?: string;
  category?: string;
  subcategory?: string;
  keyword?: string;
};

export type CategorySummary = {
  category: string;
  subcategory?: string;
  total: number;
};

export type ExpenseSummary = {
  todayTotal: number;
  monthTotal: number;
  count: number;
  byCategory: CategorySummary[];
  bySubcategory: CategorySummary[];
};
