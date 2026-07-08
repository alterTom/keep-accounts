import type dayjs from 'dayjs';
import type { ExpenseInput, PaymentMethod } from '../../shared/types';

export type ExpenseFormValues = {
  amount: number;
  date: dayjs.Dayjs;
  category: string;
  subcategory: string;
  paymentMethod: PaymentMethod;
  note?: string;
};

export const createExpenseInput = (values: ExpenseFormValues): ExpenseInput => ({
  amount: Number(values.amount),
  date: values.date.format('YYYY-MM-DD'),
  category: values.category,
  subcategory: values.subcategory,
  paymentMethod: values.paymentMethod,
  note: values.note ?? '',
});

export const getErrorMessage = (error: unknown) => {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return '保存失败，请检查填写内容后重试';
};
