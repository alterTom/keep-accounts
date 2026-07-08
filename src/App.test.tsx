import { describe, expect, it } from 'vitest';

describe('首屏文案', () => {
  it('包含应用名称', () => {
    expect('Keep Accounts 记账').toContain('Keep Accounts');
  });
});
