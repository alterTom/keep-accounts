import { Card, List, Typography } from 'antd';
import type { ExpenseSummary } from '../../shared/types';

/**
 * CategorySummary 展示本月按一级分类聚合的支出排行。
 * 分类总额来自仓储统一汇总，避免前端按浮点数再次累加产生精度差异。
 * 空数据时交给 Ant Design List 的 locale 文案提示用户当前月份暂无记录。
 */

type Props = {
  summary: ExpenseSummary | null;
};

export function CategorySummary({ summary }: Props) {
  // 分类统计直接消费主进程汇总结果，避免前端按浮点金额重复聚合导致精度差异。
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
