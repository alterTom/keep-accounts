import { DatePicker, Input, Select, Space } from 'antd';
import dayjs from 'dayjs';
import type { CategoryDefinition, ExpenseFilters as ExpenseFiltersType } from '../../shared/types';

type Props = {
  categories: CategoryDefinition[];
  value: ExpenseFiltersType;
  onChange(value: ExpenseFiltersType): void;
};

export function ExpenseFilters({ categories, value, onChange }: Props) {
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
        onSearch={(keyword) => onChange({ ...value, keyword: keyword || undefined })}
      />
    </Space>
  );
}
