import { ipcMain } from 'electron';
import { exportExpensesToCsv } from '../export/exportExpenses.js';
import type { createExpenseRepository } from '../db/expenseRepository.js';
import type { ExpenseFilters, ExpenseInput } from '../shared-types.js';

type ExpenseRepository = ReturnType<typeof createExpenseRepository>;

// IPC handler 保持薄封装：输入校验、金额换算和 SQL 参数化都集中在 repository 层，便于测试和复用。
export const registerExpenseHandlers = (repository: ExpenseRepository) => {
  ipcMain.handle('expenses:list', (_event, filters?: ExpenseFilters) => repository.list(filters ?? {}));
  ipcMain.handle('expenses:create', (_event, input: ExpenseInput) => repository.create(input));
  ipcMain.handle('expenses:update', (_event, id: number, input: ExpenseInput) => repository.update(id, input));
  ipcMain.handle('expenses:delete', (_event, id: number) => repository.delete(id));
  ipcMain.handle('expenses:summary', (_event, month: string) => repository.summary(month));
  ipcMain.handle('expenses:exportCsv', async (_event, filters?: ExpenseFilters) => exportExpensesToCsv(repository.list(filters ?? {})));
};
