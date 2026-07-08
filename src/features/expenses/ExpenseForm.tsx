import { Button, DatePicker, Form, Input, InputNumber, message, Modal } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { categories } from '../../shared/categories';
import type { Expense, PaymentMethod } from '../../shared/types';
import { CategorySelect } from './CategorySelect';
import { createExpenseInput, getErrorMessage } from './expenseFormModel';
import { PaymentMethodSelect } from './PaymentMethodSelect';

type FormValues = {
  amount: number;
  date: dayjs.Dayjs;
  category: string;
  subcategory: string;
  paymentMethod: PaymentMethod;
  note: string;
};

type Props = {
  open: boolean;
  expense?: Expense | null;
  onClose(): void;
  onSaved(): void;
};

export function ExpenseForm({ open, expense, onClose, onSaved }: Props) {
  const [form] = Form.useForm<FormValues>();
  const isEdit = Boolean(expense);
  const [saving, setSaving] = useState(false);

  const initialValues: FormValues = expense
    ? {
        amount: expense.amount,
        date: dayjs(expense.date),
        category: expense.category,
        subcategory: expense.subcategory,
        paymentMethod: expense.paymentMethod,
        note: expense.note,
      }
    : {
        amount: 0,
        date: dayjs(),
        category: categories[0].name,
        subcategory: categories[0].children[0],
        paymentMethod: '微信',
        note: '',
      };

  useEffect(() => {
    if (open) {
      form.setFieldsValue(initialValues);
    }
  }, [open, expense]);

  const save = async () => {
    setSaving(true);
    try {
      const values = await form.validateFields();
      const input = createExpenseInput(values);
      if (isEdit && expense) {
        await window.keepAccounts.updateExpense(expense.id, input);
        message.success('支出记录已更新');
      } else {
        await window.keepAccounts.createExpense(input);
        message.success('支出记录已保存');
      }
      await onSaved();
      onClose();
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={isEdit ? '编辑支出' : '新增支出'} open={open} onCancel={onClose} onOk={save} confirmLoading={saving} destroyOnHidden>
      <Form form={form} layout="vertical" initialValues={initialValues} key={expense?.id ?? 'new'}>
        <Form.Item name="amount" label="金额" rules={[{ required: true, message: '请输入金额' }]}>
          <InputNumber min={0.01} precision={2} prefix="¥" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="date" label="日期" rules={[{ required: true, message: '请选择日期' }]}>
          <DatePicker style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item shouldUpdate noStyle>
          {() => (
            <Form.Item label="分类" required>
              <CategorySelect
                category={form.getFieldValue('category')}
                subcategory={form.getFieldValue('subcategory')}
                onChange={(category, subcategory) => form.setFieldsValue({ category, subcategory })}
              />
            </Form.Item>
          )}
        </Form.Item>
        <Form.Item name="category" hidden><Input /></Form.Item>
        <Form.Item name="subcategory" hidden><Input /></Form.Item>
        <Form.Item name="paymentMethod" label="支付方式">
          <PaymentMethodSelect onChange={(paymentMethod) => form.setFieldValue('paymentMethod', paymentMethod)} />
        </Form.Item>
        <Form.Item name="note" label="备注">
          <Input placeholder="例如：工作日午餐" />
        </Form.Item>
        <Button hidden htmlType="submit" />
      </Form>
    </Modal>
  );
}
