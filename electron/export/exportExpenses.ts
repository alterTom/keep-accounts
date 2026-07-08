import { dialog } from 'electron';
import fs from 'node:fs/promises';
import type { Expense } from '../shared-types.js';

const csvEscape = (value: string | number) => {
  const text = String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

export const exportExpensesToCsv = async (expenses: Expense[]) => {
  const result = await dialog.showSaveDialog({
    title: '导出支出记录',
    defaultPath: '支出记录.csv',
    filters: [{ name: 'CSV 文件', extensions: ['csv'] }],
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  const header = ['日期', '金额', '一级分类', '二级分类', '支付方式', '备注'];
  const rows = expenses.map((expense) => [
    expense.date,
    expense.amount.toFixed(2),
    expense.category,
    expense.subcategory,
    expense.paymentMethod,
    expense.note,
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n');
  await fs.writeFile(result.filePath, `\uFEFF${csv}`, 'utf8');
  return { canceled: false, filePath: result.filePath };
};
