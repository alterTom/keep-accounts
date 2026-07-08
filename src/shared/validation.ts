import { isValidCategoryPair } from './categories';
import type { ExpenseInput, PaymentMethod } from './types';

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

export const validateExpenseInput = (input: ExpenseInput) => {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return '金额必须大于 0';
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return '日期格式必须为 YYYY-MM-DD';
  }

  if (!isValidCategoryPair(input.category, input.subcategory)) {
    return '一级分类和二级分类不匹配';
  }

  if (!paymentMethods.includes(input.paymentMethod)) {
    return '支付方式不正确';
  }

  return null;
};
