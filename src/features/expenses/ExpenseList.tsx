import { Button, Popconfirm, Space, Table } from 'antd';
import type { Expense } from '../../shared/types';

type Props = {
  expenses: Expense[];
  loading: boolean;
  onEdit(expense: Expense): void;
  onDelete(id: number): void;
};

export function ExpenseList({ expenses, loading, onEdit, onDelete }: Props) {
  return (
    <Table
      rowKey="id"
      loading={loading}
      dataSource={expenses}
      columns={[
        { title: '日期', dataIndex: 'date' },
        { title: '一级分类', dataIndex: 'category' },
        { title: '二级分类', dataIndex: 'subcategory' },
        { title: '支付方式', dataIndex: 'paymentMethod' },
        { title: '金额', dataIndex: 'amount', render: (amount: number) => `¥${amount.toFixed(2)}` },
        { title: '备注', dataIndex: 'note' },
        {
          title: '操作',
          render: (_, expense) => (
            <Space>
              <Button type="link" onClick={() => onEdit(expense)}>编辑</Button>
              <Popconfirm title="确认删除这笔支出吗？" onConfirm={() => onDelete(expense.id)}>
                <Button type="link" danger>删除</Button>
              </Popconfirm>
            </Space>
          ),
        },
      ]}
    />
  );
}
