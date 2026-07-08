import { Select, Space } from 'antd';
import { categories } from '../../shared/categories';

type Props = {
  category?: string;
  subcategory?: string;
  onChange(category: string, subcategory: string): void;
};

export function CategorySelect({ category, subcategory, onChange }: Props) {
  const currentCategory = categories.find((item) => item.name === category) ?? categories[0];

  return (
    <Space.Compact block>
      <Select
        value={currentCategory.name}
        options={categories.map((item) => ({ label: item.name, value: item.name }))}
        onChange={(nextCategory) => {
          const next = categories.find((item) => item.name === nextCategory) ?? categories[0];
          onChange(next.name, next.children[0]);
        }}
      />
      <Select
        value={subcategory ?? currentCategory.children[0]}
        options={currentCategory.children.map((item) => ({ label: item, value: item }))}
        onChange={(nextSubcategory) => onChange(currentCategory.name, nextSubcategory)}
      />
    </Space.Compact>
  );
}
