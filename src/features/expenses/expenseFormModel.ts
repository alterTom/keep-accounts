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

// 将 Ant Design 表单值转换成主进程保存载荷，统一处理 Dayjs 日期和可选备注字段。
export const createExpenseInput = (values: ExpenseFormValues): ExpenseInput => ({
  amount: Number(values.amount),
  date: values.date.format('YYYY-MM-DD'),
  category: values.category,
  subcategory: values.subcategory,
  paymentMethod: values.paymentMethod,
  note: values.note ?? '',
});

export const getErrorMessage = (error: unknown) => {
  // IPC 抛出的业务错误会以 Error 形式传回；未知错误使用通用中文提示避免泄露技术细节。
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return '保存失败，请检查填写内容后重试';
};
