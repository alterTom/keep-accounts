import { contextBridge, ipcRenderer } from 'electron';

// preload 是渲染进程唯一的主进程访问面；这里只暴露业务级方法，不暴露 ipcRenderer 或文件系统对象。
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
