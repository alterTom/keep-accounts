import { DatePicker, Input, Select, Space } from 'antd';
import dayjs from 'dayjs';
import type { CategoryDefinition, ExpenseFilters as ExpenseFiltersType } from '../../shared/types';

/**
 * ExpenseFilters 维护列表和统计共用的筛选条件。
 * 月份、一级分类、二级分类和备注关键词都会被传给主进程仓储做参数化查询。
 * 一级分类变化时必须清空二级分类，避免形成已经不属于当前一级分类的筛选组合。
 */

type Props = {
  categories: CategoryDefinition[];
  value: ExpenseFiltersType;
  onChange(value: ExpenseFiltersType): void;
};

export function ExpenseFilters({ categories, value, onChange }: Props) {
  // 二级分类选项依赖当前一级分类，一级分类清空时同步清空二级分类筛选。
  const selectedCategory = categories.find((item) => item.name === value.category);

  return (
    <Space wrap>
      <DatePicker
        picker="month"
        value={value.month ? dayjs(`${value.month}-01`) : undefined}
        onChange={(date) => onChange({ ...value, month: date?.format('YYYY-MM'), subcategory: undefined })}
        placeholder="选择月份"
      />
      <Select
        allowClear
        placeholder="一级分类"
        style={{ width: 140 }}
        value={value.category}
        options={categories.map((item) => ({ label: item.name, value: item.name }))}
        onChange={(category) => onChange({ ...value, category, subcategory: undefined })}
      />
      <Select
        allowClear
        placeholder="二级分类"
        style={{ width: 160 }}
        value={value.subcategory}
        disabled={!selectedCategory}
        options={(selectedCategory?.children ?? []).map((item) => ({ label: item, value: item }))}
        onChange={(subcategory) => onChange({ ...value, subcategory })}
      />
      <Input.Search
        allowClear
        placeholder="搜索备注"
        style={{ width: 220 }}
        // 关键词仅在用户确认搜索时更新，避免每次输入都触发数据库查询。
        onSearch={(keyword) => onChange({ ...value, keyword: keyword || undefined })}
      />
    </Space>
  );
}
