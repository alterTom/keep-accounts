import { Button, Card, ConfigProvider, Layout, message, Modal, Space, Typography } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { CategoryManager } from './features/categories/CategoryManager';
import { ExportButton } from './features/export/ExportButton';
import { SnakeGame } from './features/games/SnakeGame';
import { ExpenseFilters } from './features/expenses/ExpenseFilters';
import { ExpenseForm } from './features/expenses/ExpenseForm';
import { ExpenseList } from './features/expenses/ExpenseList';
import { CategorySummary } from './features/statistics/CategorySummary';
import { SummaryCards } from './features/statistics/SummaryCards';
import { groupCategoryItems } from './shared/categories';
import type { CategoryDefinition, CategoryItem, Expense, ExpenseFilters as ExpenseFiltersType, ExpenseSummary } from './shared/types';

const { Content, Header } = Layout;
const { Title, Text } = Typography;

export function App() {
  const [filters, setFilters] = useState<ExpenseFiltersType>({ month: dayjs().format('YYYY-MM') });
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [categoryItems, setCategoryItems] = useState<CategoryItem[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<CategoryDefinition[]>([]);
  const [loading, setLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);
  const [snakeGameOpen, setSnakeGameOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const loadCategories = async () => {
    const nextCategories = await window.keepAccounts.listCategories();
    setCategoryItems(nextCategories);
    setCategoryOptions(groupCategoryItems(nextCategories));
  };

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
    void loadCategories();
  }, []);

  useEffect(() => {
    void loadData();
  }, [filters]);

  const reloadCategoriesAndData = async () => {
    await loadCategories();
    await loadData();
  };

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
            <Title level={3} className="app-title">记账App</Title>
            <Text className="app-subtitle">记录每一笔人民币花销，按两级分类查看支出。</Text>
          </Space>
          <Space>
            <Button size="large" onClick={() => setSnakeGameOpen(true)}>小游戏</Button>
            <Button size="large" onClick={() => setCategoryManagerOpen(true)}>分类管理</Button>
            <ExportButton filters={filters} />
            <Button type="primary" size="large" onClick={openCreateForm}>新增支出</Button>
          </Space>
        </Header>
        <Content className="app-content">
          <SummaryCards summary={summary} />
          <Card
            className="section-card"
            title="分类管理"
            extra={<Button onClick={() => setCategoryManagerOpen(true)}>管理分类</Button>}
          >
            <Text className="app-subtitle">
              管理一级分类和二级分类。默认分类不可修改或删除，自建分类可新增、编辑、删除。
            </Text>
          </Card>
          <Card className="section-card" title="支出记录" extra={<ExpenseFilters categories={categoryOptions} value={filters} onChange={setFilters} />}>
            <ExpenseList expenses={expenses} loading={loading} onEdit={openEditForm} onDelete={deleteExpense} />
          </Card>
          <CategorySummary summary={summary} />
        </Content>
      </Layout>
      <ExpenseForm
        open={formOpen}
        categories={categoryOptions}
        expense={editingExpense}
        onClose={() => setFormOpen(false)}
        onSaved={loadData}
      />
      <Modal
        title="贪吃蛇小游戏"
        open={snakeGameOpen}
        onCancel={() => setSnakeGameOpen(false)}
        footer={null}
        width={560}
        destroyOnHidden
      >
        <SnakeGame />
      </Modal>
      <CategoryManager
        open={categoryManagerOpen}
        categories={categoryItems}
        onClose={() => setCategoryManagerOpen(false)}
        onChanged={reloadCategoriesAndData}
      />
    </ConfigProvider>
  );
}

