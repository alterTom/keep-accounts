import { Button, Form, Input, message, Modal, Popconfirm, Space, Table, Tag } from 'antd';
import { useEffect, useState } from 'react';
import type { CategoryInput, CategoryItem } from '../../shared/types';
import { getErrorMessage } from '../expenses/expenseFormModel';

/**
 * 分类管理弹窗用于维护用户自建一级/二级分类。
 * 默认分类在前端禁用编辑和删除按钮，后端仍会执行最终保护，防止绕过 UI 的 IPC 调用。
 * 分类变更后通过 onChanged 让 App 同步刷新分类选项和支出数据，避免表单选项过期。
 */

type Props = {
  open: boolean;
  categories: CategoryItem[];
  onClose(): void;
  onChanged(): Promise<void>;
};

type FormValues = CategoryInput;

export function CategoryManager({ open, categories, onClose, onChanged }: Props) {
  const [form] = Form.useForm<FormValues>();
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      // 关闭弹窗时清空编辑状态，避免下次打开仍处于修改上一条分类的模式。
      form.resetFields();
      setEditingCategory(null);
    }
  }, [open, form]);

  const startEdit = (category: CategoryItem) => {
    // 编辑分类前把当前值写入表单；默认分类按钮禁用，后端仍会再次保护。
    setEditingCategory(category);
    form.setFieldsValue({ name: category.name, subcategory: category.subcategory });
  };

  const resetForm = () => {
    setEditingCategory(null);
    form.resetFields();
  };

  const save = async () => {
    setSaving(true);
    try {
      const values = await form.validateFields();
      if (editingCategory) {
        // 自建分类修改可能影响历史流水，因此后端会拒绝已被支出记录引用的分类。
        await window.keepAccounts.updateCategory(editingCategory.id, values);
        message.success('分类已更新');
      } else {
        await window.keepAccounts.createCategory(values);
        message.success('分类已新增');
      }
      resetForm();
      await onChanged();
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (category: CategoryItem) => {
    try {
      // 删除分类前由仓储层检查默认分类和历史流水占用，前端只负责用户交互确认。
      await window.keepAccounts.deleteCategory(category.id);
      message.success('分类已删除');
      await onChanged();
    } catch (error) {
      message.error(getErrorMessage(error));
    }
  };

  return (
    <Modal title="分类管理" open={open} onCancel={onClose} footer={null} width={760} destroyOnHidden>
      <Form form={form} layout="inline" className="category-form">
        <Form.Item name="name" rules={[{ required: true, message: '请输入一级分类' }]}>
          <Input placeholder="一级分类" />
        </Form.Item>
        <Form.Item name="subcategory" rules={[{ required: true, message: '请输入二级分类' }]}>
          <Input placeholder="二级分类" />
        </Form.Item>
        <Space>
          <Button type="primary" loading={saving} onClick={save}>{editingCategory ? '保存修改' : '新增分类'}</Button>
          {editingCategory ? <Button onClick={resetForm}>取消编辑</Button> : null}
        </Space>
      </Form>
      <Table
        rowKey="id"
        size="small"
        pagination={{ pageSize: 8 }}
        dataSource={categories}
        columns={[
          { title: '一级分类', dataIndex: 'name' },
          { title: '二级分类', dataIndex: 'subcategory' },
          {
            title: '类型',
            dataIndex: 'type',
            render: (type: CategoryItem['type']) => <Tag color={type === 'default' ? 'blue' : 'green'}>{type === 'default' ? '默认' : '自建'}</Tag>,
          },
          {
            title: '操作',
            render: (_, category) => (
              <Space>
                <Button type="link" size="small" disabled={category.type === 'default'} onClick={() => startEdit(category)}>编辑</Button>
                <Popconfirm title="确认删除该分类？" onConfirm={() => deleteCategory(category)} disabled={category.type === 'default'}>
                  <Button type="link" size="small" danger disabled={category.type === 'default'}>删除</Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </Modal>
  );
}
