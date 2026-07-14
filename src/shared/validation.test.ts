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

  it('拒绝不存在的日历日期', () => {
    expect(validateExpenseInput({ ...validExpense, date: '2026-99-99' })).toBe('日期格式必须为有效的 YYYY-MM-DD');
  });

  it('支持传入动态分类进行校验', () => {
    expect(validateExpenseInput({ ...validExpense, category: '投资', subcategory: '基金' }, [
      { name: '投资', children: ['基金'] },
    ])).toBeNull();
  });
});
