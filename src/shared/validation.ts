import { defaultCategories } from './categories';
import type { CategoryDefinition, ExpenseInput, PaymentMethod } from './types';

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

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
  return categories.some((item) => item.name === category && item.children.includes(subcategory));
};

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
