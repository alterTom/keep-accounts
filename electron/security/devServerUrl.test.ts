import { describe, expect, it } from 'vitest';
import { normalizeAllowedDevServerUrl } from './devServerUrl';

describe('开发服务器 URL 白名单', () => {
  it('只允许本机 http 开发服务器地址', () => {
    expect(normalizeAllowedDevServerUrl('http://127.0.0.1:5173')).toBe('http://127.0.0.1:5173/');
    expect(normalizeAllowedDevServerUrl('http://localhost:5173')).toBe('http://localhost:5173/');
  });

  it('拒绝非本机、非 http 或格式非法的开发服务器地址', () => {
    expect(normalizeAllowedDevServerUrl('https://127.0.0.1:5173')).toBeNull();
    expect(normalizeAllowedDevServerUrl('http://example.com:5173')).toBeNull();
    expect(normalizeAllowedDevServerUrl('file:///C:/tmp/index.html')).toBeNull();
    expect(normalizeAllowedDevServerUrl('not-a-url')).toBeNull();
  });
});
