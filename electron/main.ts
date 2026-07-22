import { app, BrowserWindow, dialog } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { createCategoryRepository } from './db/categoryRepository.js';
import { createDatabase } from './db/database.js';
import { createExpenseRepository } from './db/expenseRepository.js';
import { registerCategoryHandlers } from './ipc/categoryHandlers.js';
import { registerExpenseHandlers } from './ipc/expenseHandlers.js';
import { normalizeAllowedDevServerUrl } from './security/devServerUrl.js';

/**
 * Electron 主进程入口负责窗口、安全边界、数据库和 IPC 注册。
 * 渲染进程禁止 Node 集成，所有本地能力必须经 preload 白名单 API 间接调用。
 * 启动过程中的错误会写入 userData/startup.log，并弹出中文错误框，便于打包后排障。
 * 开发模式仅允许加载本机 Vite 地址，防止环境变量被污染后加载远程页面复用本地权限。
 */

let mainWindow: BrowserWindow | null = null;

// 启动日志写入用户数据目录，避免打包后控制台不可见时丢失排障线索。
const writeStartupLog = (message: string) => {
  const logPath = path.join(app.getPath('userData'), 'startup.log');
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.appendFileSync(logPath, `${new Date().toISOString()} ${message}\n`);
};

// 启动异常同时记录到日志和桌面弹窗，保证用户能看到失败原因，开发者也能追踪堆栈。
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
      // 渲染进程只通过 preload 暴露的白名单 API 访问主进程能力，降低 XSS 后直接碰触 Node/Electron 的风险。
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

  // 开发服务器 URL 只允许本机固定端口，避免环境变量被污染后加载远程页面并获得 preload API。
  const devServerUrl = normalizeAllowedDevServerUrl(process.env.VITE_DEV_SERVER_URL);
  if (devServerUrl) {
    writeStartupLog(`loading dev url ${devServerUrl}`);
    await mainWindow.loadURL(devServerUrl);
  } else if (process.env.VITE_DEV_SERVER_URL) {
    throw new Error('开发服务器地址不在允许范围内');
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
