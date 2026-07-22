const allowedDevServerHosts = new Set(['127.0.0.1', 'localhost']);
const allowedDevServerPort = '5173';

/**
 * 开发服务器地址来自环境变量，属于需要校验的配置输入。
 * 只允许 http://127.0.0.1:5173 和 http://localhost:5173，避免远程页面获得 preload API。
 * 返回 null 表示调用方必须回退到本地文件或直接拒绝启动，而不能继续 loadURL 原始输入。
 */

// 归一化并白名单校验开发服务器地址，阻止通过环境变量加载远程页面并复用本地 preload 权限。
export const normalizeAllowedDevServerUrl = (rawUrl: string | undefined) => {
  if (!rawUrl) {
    return null;
  }

  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:') {
      return null;
    }
    if (!allowedDevServerHosts.has(url.hostname)) {
      return null;
    }
    if (url.port !== allowedDevServerPort) {
      return null;
    }
    if (url.username || url.password) {
      return null;
    }
    // URL.toString() 统一补齐尾部斜杠，方便日志、测试和 BrowserWindow.loadURL 使用同一格式。
    return url.toString();
  } catch {
    return null;
  }
};
