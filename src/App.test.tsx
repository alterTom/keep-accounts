import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { App } from './App';

describe('首屏文案', () => {
  it('服务端渲染首屏骨架并包含应用名称', () => {
    const html = renderToString(<App />);

    expect(html).toContain('记账App');
    expect(html).toContain('小游戏');
    expect(html).toContain('新增支出');
  });
});
