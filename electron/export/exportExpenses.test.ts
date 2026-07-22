import { dialog } from 'electron';
import fs from 'node:fs/promises';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportExpensesToCsv } from './exportExpenses';
import type { Expense } from '../shared-types';

vi.mock('electron', () => ({
  dialog: {
    showSaveDialog: vi.fn(),
  },
}));

vi.mock('node:fs/promises', () => ({
  default: {
    writeFile: vi.fn(),
  },
}));

const showSaveDialog = vi.mocked(dialog.showSaveDialog);
const writeFile = vi.mocked(fs.writeFile);

const createExpense = (overrides: Partial<Expense> = {}): Expense => ({
  id: 1,
  amount: 12.5,
  date: '2026-07-16',
  category: '餐饮',
  subcategory: '午餐',
  paymentMethod: '微信',
  note: '午餐',
  createdAt: '2026-07-16T00:00:00.000Z',
  updatedAt: '2026-07-16T00:00:00.000Z',
  ...overrides,
});

describe('支出 CSV 导出', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('用户取消保存时不写入文件', async () => {
    showSaveDialog.mockResolvedValue({ canceled: true });

    await expect(exportExpensesToCsv([createExpense()])).resolves.toEqual({ canceled: true });
    expect(writeFile).not.toHaveBeenCalled();
  });

  it('以 UTF-8 BOM 写入 CSV 表头和支出记录', async () => {
    showSaveDialog.mockResolvedValue({ canceled: false, filePath: 'D:/exports/支出记录.csv' });

    await expect(exportExpensesToCsv([createExpense({ amount: 8 })])).resolves.toEqual({
      canceled: false,
      filePath: 'D:/exports/支出记录.csv',
    });

    expect(writeFile).toHaveBeenCalledWith(
      'D:/exports/支出记录.csv',
      '\uFEFF日期,金额,一级分类,二级分类,支付方式,备注\n2026-07-16,8.00,餐饮,午餐,微信,午餐',
      'utf8',
    );
  });

  it('正确转义包含逗号、双引号和换行的 CSV 字段', async () => {
    showSaveDialog.mockResolvedValue({ canceled: false, filePath: 'D:/exports/支出记录.csv' });

    await exportExpensesToCsv([
      createExpense({
        category: '娱乐,休闲',
        subcategory: '电影"演出',
        note: '第一行\n第二行',
      }),
    ]);

    expect(writeFile).toHaveBeenCalledWith(
      'D:/exports/支出记录.csv',
      '\uFEFF日期,金额,一级分类,二级分类,支付方式,备注\n2026-07-16,12.50,"娱乐,休闲","电影""演出",微信,"第一行\n第二行"',
      'utf8',
    );
  });

  it('导出可被表格软件识别为公式的文本时添加前缀防护', async () => {
    showSaveDialog.mockResolvedValue({ canceled: false, filePath: 'D:/exports/支出记录.csv' });

    await exportExpensesToCsv([
      createExpense({
        category: '=IMPORTXML("https://example.com")',
        subcategory: '+SUM(1,2)',
        note: '@HYPERLINK("https://example.com")',
      }),
    ]);

    expect(writeFile).toHaveBeenCalledWith(
      'D:/exports/支出记录.csv',
      '\uFEFF日期,金额,一级分类,二级分类,支付方式,备注\n2026-07-16,12.50,"\'=IMPORTXML(""https://example.com"")","\'+SUM(1,2)",微信,"\'@HYPERLINK(""https://example.com"")"',
      'utf8',
    );
  });
});
