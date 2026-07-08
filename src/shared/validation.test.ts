import { describe, expect, it } from 'vitest';
import { validateExpenseInput } from './validation';

const validExpense = {
  amount: 12.5,
  date: '2026-07-07',
  category: '餐饮',
  subcategory: '午餐',
  note: '午餐',
  paymentMethod: '微信' as const,
};

describe('支出输入校验', () => {
  it('接受合法支出记录', () => {
    expect(validateExpenseInput(validExpense)).toBeNull();
  });

  it('拒绝小于等于 0 的金额', () => {
    expect(validateExpenseInput({ ...validExpense, amount: 0 })).toBe('金额必须大于 0');
  });

  it('拒绝不匹配的两级分类', () => {
    expect(validateExpenseInput({ ...validExpense, category: '餐饮', subcategory: '公交地铁' })).toBe('一级分类和二级分类不匹配');
  });
});
