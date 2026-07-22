import { Card, Col, Row, Statistic } from 'antd';
import type { ExpenseSummary } from '../../shared/types';

/**
 * SummaryCards 展示首页核心统计指标。
 * 它不在前端重新计算金额，而是直接使用主进程按整数分汇总后的 ExpenseSummary。
 * summary 为空时显示 0，保证首屏异步加载前也能稳定渲染。
 */

type Props = {
  summary: ExpenseSummary | null;
};

export function SummaryCards({ summary }: Props) {
  // summary 尚未加载时展示 0，避免首页初始渲染因异步数据为空而闪烁错误状态。
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card><Statistic title="今日支出" value={summary?.todayTotal ?? 0} prefix="¥" precision={2} /></Card>
      </Col>
      <Col xs={24} md={8}>
        <Card><Statistic title="本月支出" value={summary?.monthTotal ?? 0} prefix="¥" precision={2} /></Card>
      </Col>
      <Col xs={24} md={8}>
        <Card><Statistic title="本月记录" value={summary?.count ?? 0} suffix="笔" /></Card>
      </Col>
    </Row>
  );
}
