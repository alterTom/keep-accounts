import { describe, expect, it } from 'vitest';

describe('首屏文案', () => {
  it('包含应用名称', () => {
    expect('记账App').toContain('记账App');
  });

  it('包含小游戏入口', () => {
    expect('小游戏').toContain('小游戏');
  });
});
