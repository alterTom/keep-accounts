import { Button, Card, ConfigProvider, Layout, message, Space, Typography } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { ExportButton } from './features/export/ExportButton';
import { ExpenseFilters } from './features/expenses/ExpenseFilters';
import { ExpenseForm } from './features/expenses/ExpenseForm';
import { ExpenseList } from './features/expenses/ExpenseList';
import { CategorySummary } from './features/statistics/CategorySummary';
import { SummaryCards } from './features/statistics/SummaryCards';
import type { Expense, ExpenseFilters as ExpenseFiltersType, ExpenseSummary } from './shared/types';

const { Content, Header } = Layout;
const { Title, Text } = Typography;

export function App() {
  const [filters, setFilters] = useState<ExpenseFiltersType>({ month: dayjs().format('YYYY-MM') });
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [nextExpenses, nextSummary] = await Promise.all([
        window.keepAccounts.listExpenses(filters),
        window.keepAccounts.getSummary(filters.month ?? dayjs().format('YYYY-MM')),
      ]);
      setExpenses(nextExpenses);
      setSummary(nextSummary);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [filters]);

  const deleteExpense = async (id: number) => {
    await window.keepAccounts.deleteExpense(id);
    message.success('支出记录已删除');
    await loadData();
  };

  const openCreateForm = () => {
    setEditingExpense(null);
    setFormOpen(true);
  };

  const openEditForm = (expense: Expense) => {
    setEditingExpense(expense);
    setFormOpen(true);
  };

  return (
    <ConfigProvider locale={zhCN}>
      <Layout className="app-shell">
        <Header className="app-header">
          <Space direction="vertical" size={0}>
            <Title level={3} className="app-title">Keep Accounts 记账</Title>
            <Text className="app-subtitle">记录每一笔人民币花销，按两级分类查看支出。</Text>
          </Space>
          <Space>
            <ExportButton filters={filters} />
            <Button type="primary" size="large" onClick={openCreateForm}>新增支出</Button>
          </Space>
        </Header>
        <Content className="app-content">
          <SummaryCards summary={summary} />
          <Card className="section-card" title="支出记录" extra={<ExpenseFilters value={filters} onChange={setFilters} />}>
            <ExpenseList expenses={expenses} loading={loading} onEdit={openEditForm} onDelete={deleteExpense} />
          </Card>
          <CategorySummary summary={summary} />
        </Content>
      </Layout>
      <ExpenseForm
        open={formOpen}
        expense={editingExpense}
        onClose={() => setFormOpen(false)}
        onSaved={loadData}
      />
    </ConfigProvider>
  );
}
