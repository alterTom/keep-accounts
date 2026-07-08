import type { Expense, ExpenseFilters, ExpenseInput, ExpenseSummary } from './types';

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
};

declare global {
  interface Window {
    keepAccounts: KeepAccountsApi;
  }
}
