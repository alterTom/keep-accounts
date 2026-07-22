import { dialog } from 'electron';
import fs from 'node:fs/promises';
import type { Expense } from '../shared-types.js';

/**
 * CSV 导出模块把当前筛选结果写入用户选择的文件。
 * 文件路径只来自 Electron 保存对话框，渲染进程不能直接指定任意路径。
 * 所有文本字段同时处理 CSV 引号转义和表格公式前缀防护，避免备注或分类被 Excel 当公式执行。
 * 金额固定输出两位小数，保持与应用内人民币展示一致。
 */

const formulaPrefixPattern = /^\s*[=+\-@]/;

// 表格软件会把 =、+、-、@ 开头的文本当公式执行，导出用户输入前加单引号降低 CSV 注入风险。
const preventSpreadsheetFormula = (value: string | number) => {
  const text = String(value);
  return formulaPrefixPattern.test(text) ? `'${text}` : text;
};

// CSV 字段转义必须在公式防护之后执行，这样新增的单引号也会被正确包进字段内容。
const csvEscape = (value: string | number) => {
  const text = preventSpreadsheetFormula(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

export const exportExpensesToCsv = async (expenses: Expense[]) => {
  // 保存路径由系统对话框返回，避免渲染进程直接传入任意路径造成文件覆盖风险。
  const result = await dialog.showSaveDialog({
    title: '导出支出记录',
    defaultPath: '支出记录.csv',
    filters: [{ name: 'CSV 文件', extensions: ['csv'] }],
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  const header = ['日期', '金额', '一级分类', '二级分类', '支付方式', '备注'];
  // 金额导出为固定两位小数字符串，保持 CSV 展示和应用内人民币金额语义一致。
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
