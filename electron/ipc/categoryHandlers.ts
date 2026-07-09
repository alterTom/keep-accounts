import { ipcMain } from 'electron';
import type { createCategoryRepository } from '../db/categoryRepository.js';
import type { CategoryInput } from '../shared-types.js';

type CategoryRepository = ReturnType<typeof createCategoryRepository>;

export const registerCategoryHandlers = (repository: CategoryRepository) => {
  ipcMain.handle('categories:list', () => repository.list());
  ipcMain.handle('categories:create', (_event, input: CategoryInput) => repository.create(input));
  ipcMain.handle('categories:update', (_event, id: number, input: CategoryInput) => repository.update(id, input));
  ipcMain.handle('categories:delete', (_event, id: number) => repository.delete(id));
};
