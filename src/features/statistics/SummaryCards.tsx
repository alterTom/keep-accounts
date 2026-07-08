import { Card, Col, Row, Statistic } from 'antd';
import type { ExpenseSummary } from '../../shared/types';

type Props = {
  summary: ExpenseSummary | null;
};

export function SummaryCards({ summary }: Props) {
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
