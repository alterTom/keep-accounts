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
import { getErrorMessage } from './features/expenses/expenseFormModel';
import { groupCategoryItems } from './shared/categories';
import type { CategoryDefinition, CategoryItem, Expense, ExpenseFilters as ExpenseFiltersType, ExpenseSummary } from './shared/types';

/**
 * App 是渲染进程的页面协调层。
 * 它不直接访问数据库或文件系统，只通过 window.keepAccounts 调用 preload 暴露的业务 API。
 * 列表、统计、分类选项和弹窗状态都在这里汇总，确保新增、编辑、删除、分类维护后刷新口径一致。
 * 组件内部的错误处理以中文 message 展示，避免异步 IPC 失败时界面静默无响应。
 * 复杂业务规则仍由主进程仓储兜底，前端主要负责用户交互、筛选条件和展示状态。
 */

const { Content, Header } = Layout;
const { Title, Text } = Typography;

export function App() {
  // 默认筛选当前月份，确保首页统计和列表都围绕用户最常看的本月支出展开。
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
    try {
      const nextCategories = await window.keepAccounts.listCategories();
      setCategoryItems(nextCategories);
      // 表单下拉需要按一级分类聚合二级分类，管理表格则保留数据库原始分类行。
      setCategoryOptions(groupCategoryItems(nextCategories));
    } catch (error) {
      message.error(getErrorMessage(error));
    }
  };

  /**
   * 加载当前筛选范围内的支出列表和汇总数据。
   * Promise.all 让列表和统计尽量同时更新，finally 保证任何失败都能结束 loading 状态。
   */
  const loadData = async () => {
    setLoading(true);
    try {
      // 列表和汇总使用同一筛选月份并行加载，避免用户看到列表和统计口径短暂不一致。
      const [nextExpenses, nextSummary] = await Promise.all([
        window.keepAccounts.listExpenses(filters),
        window.keepAccounts.getSummary(filters.month ?? dayjs().format('YYYY-MM')),
      ]);
      setExpenses(nextExpenses);
      setSummary(nextSummary);
    } catch (error) {
      message.error(getErrorMessage(error));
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
    // 分类变化可能影响表单选项和当前列表展示，因此保存分类后同时刷新分类和支出数据。
    await loadCategories();
    await loadData();
  };

  const deleteExpense = async (id: number) => {
    try {
      await window.keepAccounts.deleteExpense(id);
      message.success('支出记录已删除');
      // 删除成功后立即刷新当前筛选范围，避免表格中残留已删除记录。
      await loadData();
    } catch (error) {
      message.error(getErrorMessage(error));
    }
  };

  const openCreateForm = () => {
    // 新建时清空编辑对象，表单组件会基于当前分类列表生成默认值。
    setEditingExpense(null);
    setFormOpen(true);
  };

  const openEditForm = (expense: Expense) => {
    // 编辑对象完整传入表单，避免列表字段和保存字段之间出现隐式二次查询。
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

