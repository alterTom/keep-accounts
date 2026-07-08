import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { createExpenseInput } from './expenseFormModel';

describe('支出表单数据转换', () => {
  it('把表单金额、日期、分类和支付方式转换为可保存数据', () => {
    expect(createExpenseInput({
      amount: 20.2,
      date: dayjs('2026-07-07'),
      category: '餐饮',
      subcategory: '午餐',
      paymentMethod: '微信',
      note: '',
    })).toEqual({
      amount: 20.2,
      date: '2026-07-07',
      category: '餐饮',
      subcategory: '午餐',
      paymentMethod: '微信',
      note: '',
    });
  });
});
