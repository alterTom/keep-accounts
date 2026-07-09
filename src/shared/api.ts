import type { CategoryInput, CategoryItem, Expense, ExpenseFilters, ExpenseInput, ExpenseSummary } from './types';

export type ExportResult = {
  canceled: boolean;
  filePath?: string;
};

export type KeepAccountsApi = {
  listExpenses(filters?: ExpenseFilters): Promise<Expense[]>;
  createExpense(input: ExpenseInput): Promise<Expense>;
  updateExpense(id: number, input: ExpenseInput): Promise<Expense>;
  deleteExpense(id: number): Promise<boolean>;
  getSummary(month: string): Promise<ExpenseSummary>;
  exportCsv(filters?: ExpenseFilters): Promise<ExportResult>;
  listCategories(): Promise<CategoryItem[]>;
  createCategory(input: CategoryInput): Promise<CategoryItem>;
  updateCategory(id: number, input: CategoryInput): Promise<CategoryItem>;
  deleteCategory(id: number): Promise<boolean>;
};

declare global {
  interface Window {
    keepAccounts: KeepAccountsApi;
  }
}
