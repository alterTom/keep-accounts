import type { CategoryInput, CategoryItem, Expense, ExpenseFilters, ExpenseInput, ExpenseSummary } from './types';

/**
 * api.ts 描述渲染进程能调用的完整业务能力。
 * 它对应 preload 中 exposeInMainWorld 暴露的对象，不应包含底层 Electron、Node 或数据库对象。
 * 组件只依赖这些业务方法，有助于保持 UI 与本地文件系统、SQLite 和 IPC 细节解耦。
 * 新增 API 时需要同步更新 preload、ipc handlers、仓储方法和必要的单元测试。
 */

export type ExportResult = {
  // canceled 表示用户在系统保存对话框中主动取消，不应作为错误提示。
  canceled: boolean;
  filePath?: string;
};

// preload 暴露给渲染进程的唯一业务 API 面，类型在前端集中声明以约束组件调用。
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
