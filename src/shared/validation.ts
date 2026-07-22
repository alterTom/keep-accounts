import { defaultCategories } from './categories';
import type { CategoryDefinition, ExpenseInput, PaymentMethod } from './types';

/**
 * 前端校验模块提供即时表单反馈，目标是尽早发现明显输入错误。
 * 这里不是安全边界：渲染进程可能被绕过，所以主进程仓储必须重复执行关键校验。
 * 日期校验使用真实日历判断，分类校验支持传入动态分类列表以兼容用户自建分类。
 */

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

// 与主进程保持一致，只接受真实日历日期，避免前端先放过无效日期再由后端拒绝。
const isValidDateString = (date: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
};

const isValidCategoryPair = (categories: CategoryDefinition[], category: string, subcategory: string) => {
  // 前端校验支持传入动态分类，保证用户自建分类可以立即用于新增支出。
  return categories.some((item) => item.name === category && item.children.includes(subcategory));
};

// 表单级校验用于快速反馈，主进程仓储仍是最终数据完整性边界。
export const validateExpenseInput = (input: ExpenseInput, categories: CategoryDefinition[] = defaultCategories) => {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return '金额必须大于 0';
  }

  if (!isValidDateString(input.date)) {
    return '日期格式必须为有效的 YYYY-MM-DD';
  }

  if (!isValidCategoryPair(categories, input.category, input.subcategory)) {
    return '一级分类和二级分类不匹配';
  }

  if (!paymentMethods.includes(input.paymentMethod)) {
    return '支付方式不正确';
  }

  return null;
};
