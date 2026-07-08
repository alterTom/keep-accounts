import { Card, List, Typography } from 'antd';
import type { ExpenseSummary } from '../../shared/types';

type Props = {
  summary: ExpenseSummary | null;
};

export function CategorySummary({ summary }: Props) {
  return (
    <Card title="本月分类统计" className="section-card">
      <List
        dataSource={summary?.byCategory ?? []}
        locale={{ emptyText: '暂无分类统计' }}
        renderItem={(item) => (
          <List.Item>
            <Typography.Text>{item.category}</Typography.Text>
            <Typography.Text strong>¥{item.total.toFixed(2)}</Typography.Text>
          </List.Item>
        )}
      />
    </Card>
  );
}
