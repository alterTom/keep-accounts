import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('keepAccounts', {
  listExpenses: (filters = {}) => ipcRenderer.invoke('expenses:list', filters),
  createExpense: (input: unknown) => ipcRenderer.invoke('expenses:create', input),
  updateExpense: (id: number, input: unknown) => ipcRenderer.invoke('expenses:update', id, input),
  deleteExpense: (id: number) => ipcRenderer.invoke('expenses:delete', id),
  getSummary: (month: string) => ipcRenderer.invoke('expenses:summary', month),
  exportCsv: (filters = {}) => ipcRenderer.invoke('expenses:exportCsv', filters),
  listCategories: () => ipcRenderer.invoke('categories:list'),
  createCategory: (input: unknown) => ipcRenderer.invoke('categories:create', input),
  updateCategory: (id: number, input: unknown) => ipcRenderer.invoke('categories:update', id, input),
  deleteCategory: (id: number) => ipcRenderer.invoke('categories:delete', id),
});
