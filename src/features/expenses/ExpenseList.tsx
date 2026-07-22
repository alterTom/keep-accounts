import { Button, Popconfirm, Space, Table } from 'antd';
import type { Expense } from '../../shared/types';

/**
 * ExpenseList 是纯展示组件，不直接访问 IPC 或维护筛选状态。
 * 这样删除、编辑和刷新逻辑都集中在 App 中，避免列表组件自行改变全局数据口径。
 * 表格列只格式化用户可见字段，金额以两位小数展示，保持与仓储层整数分统计结果一致。
 */

type Props = {
  expenses: Expense[];
  loading: boolean;
  onEdit(expense: Expense): void;
  onDelete(id: number): void;
};

export function ExpenseList({ expenses, loading, onEdit, onDelete }: Props) {
  // 表格只负责展示和触发编辑/删除，数据刷新和错误处理由 App 统一协调。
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
