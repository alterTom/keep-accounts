import { Button, message } from 'antd';
import type { ExpenseFilters } from '../../shared/types';

type Props = {
  filters: ExpenseFilters;
};

export function ExportButton({ filters }: Props) {
  const exportCsv = async () => {
    const result = await window.keepAccounts.exportCsv(filters);
    if (result.canceled) {
      return;
    }
    message.success(`已导出到：${result.filePath}`);
  };

  return <Button onClick={exportCsv}>导出 CSV</Button>;
}
