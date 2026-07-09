import { app, BrowserWindow, dialog } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { createCategoryRepository } from './db/categoryRepository.js';
import { createDatabase } from './db/database.js';
import { createExpenseRepository } from './db/expenseRepository.js';
import { registerCategoryHandlers } from './ipc/categoryHandlers.js';
import { registerExpenseHandlers } from './ipc/expenseHandlers.js';

let mainWindow: BrowserWindow | null = null;

const writeStartupLog = (message: string) => {
  const logPath = path.join(app.getPath('userData'), 'startup.log');
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.appendFileSync(logPath, `${new Date().toISOString()} ${message}\n`);
};

const showStartupError = (error: unknown) => {
  const message = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  writeStartupLog(`ERROR ${message}`);
  dialog.showErrorBox('记账App 启动失败', message);
};

process.on('uncaughtException', showStartupError);
process.on('unhandledRejection', showStartupError);

const createMainWindow = async () => {
  writeStartupLog('creating main window');
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 960,
    minHeight: 640,
    title: '记账App',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.once('ready-to-show', () => {
    writeStartupLog('ready to show');
    mainWindow?.show();
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    showStartupError(new Error(`页面加载失败: ${errorCode} ${errorDescription} ${validatedURL}`));
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    writeStartupLog(`loading dev url ${devServerUrl}`);
    await mainWindow.loadURL(devServerUrl);
  } else {
    const filePath = path.join(__dirname, '..', 'dist', 'index.html');
    writeStartupLog(`loading file ${filePath}`);
    await mainWindow.loadFile(filePath);
  }
};

app.whenReady().then(async () => {
  try {
    writeStartupLog('app ready');
    const database = createDatabase();
    writeStartupLog('database created');
    const expenseRepository = createExpenseRepository(database);
    const categoryRepository = createCategoryRepository(database);
    registerExpenseHandlers(expenseRepository);
    registerCategoryHandlers(categoryRepository);
    writeStartupLog('handlers registered');

    await createMainWindow();

    app.on('activate', async () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        await createMainWindow();
      }
    });
  } catch (error) {
    showStartupError(error);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
