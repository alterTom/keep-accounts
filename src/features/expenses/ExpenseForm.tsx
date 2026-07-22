import { Button, DatePicker, Form, Input, InputNumber, message, Modal } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import type { CategoryDefinition, Expense, PaymentMethod } from '../../shared/types';
import { CategorySelect } from './CategorySelect';
import { createExpenseInput, getErrorMessage } from './expenseFormModel';
import { PaymentMethodSelect } from './PaymentMethodSelect';

/**
 * 支出表单同时支持新增和编辑。
 * 它负责把 Ant Design 控件状态整理成 ExpenseInput，但不承担最终数据完整性判断。
 * 保存动作会走 preload API，主进程仓储会再次校验金额、日期、分类组合和支付方式。
 * 分类字段由 CategorySelect 维护，隐藏 Form 字段用于保持提交模型和显示控件一致。
 */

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
  categories: CategoryDefinition[];
  expense?: Expense | null;
  onClose(): void;
  onSaved(): void;
};

export function ExpenseForm({ open, categories, expense, onClose, onSaved }: Props) {
  const [form] = Form.useForm<FormValues>();
  const isEdit = Boolean(expense);
  const [saving, setSaving] = useState(false);
  // 新建记录时使用当前第一个可用分类作为默认值，避免空分类提交到后端被拒绝。
  const firstCategory = categories[0];

  // initialValues 同时服务新增和编辑场景，编辑时完整还原已有记录，新增时生成合理默认值。
  const initialValues: FormValues = useMemo(() => expense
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
        category: firstCategory?.name ?? '',
        subcategory: firstCategory?.children[0] ?? '',
        paymentMethod: '微信',
        note: '',
      }, [expense, firstCategory]);

  useEffect(() => {
    if (open) {
      // Modal 复用同一个 Form 实例，打开时显式刷新字段，避免上一次编辑内容残留。
      form.setFieldsValue(initialValues);
    }
  }, [open, expense, initialValues, form]);

  const save = async () => {
    setSaving(true);
    try {
      const values = await form.validateFields();
      // 表单值先转换为纯数据对象，再交给 IPC；主进程仍会执行最终业务校验。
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
                categories={categories}
                category={form.getFieldValue('category')}
                subcategory={form.getFieldValue('subcategory')}
                onChange={(category, subcategory) => form.setFieldsValue({ category, subcategory })}
              />
            </Form.Item>
          )}
        </Form.Item>
        {/* 隐藏字段让分类选择组件与 Form 校验/提交模型保持同一份值。 */}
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
