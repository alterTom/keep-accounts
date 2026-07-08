import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { createDatabase } from './db/database.js';
import { createExpenseRepository } from './db/expenseRepository.js';
import { registerExpenseHandlers } from './ipc/expenseHandlers.js';

const createMainWindow = async () => {
  const mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 960,
    minHeight: 640,
    title: 'Keep Accounts',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    await mainWindow.loadURL(devServerUrl);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
};

app.whenReady().then(async () => {
  const database = createDatabase();
  const repository = createExpenseRepository(database);
  registerExpenseHandlers(repository);

  await createMainWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
