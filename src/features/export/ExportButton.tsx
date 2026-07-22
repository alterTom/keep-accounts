import { Button, message } from 'antd';
import type { ExpenseFilters } from '../../shared/types';

/**
 * ExportButton 只负责触发当前筛选条件下的 CSV 导出。
 * 真正的文件路径选择、CSV 转义和公式注入防护都在主进程完成，渲染进程不直接写文件。
 * 用户取消保存对话框时不提示错误，只有成功写入后展示保存路径。
 */

type Props = {
  filters: ExpenseFilters;
};

export function ExportButton({ filters }: Props) {
  const exportCsv = async () => {
    // 导出复用当前筛选条件，用户看到的列表范围和保存到 CSV 的范围保持一致。
    const result = await window.keepAccounts.exportCsv(filters);
    if (result.canceled) {
      return;
    }
    message.success(`已导出到：${result.filePath}`);
  };

  return <Button onClick={exportCsv}>导出 CSV</Button>;
}
