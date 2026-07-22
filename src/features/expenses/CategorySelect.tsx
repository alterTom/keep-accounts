import { Select, Space } from 'antd';
import type { CategoryDefinition } from '../../shared/types';

/**
 * CategorySelect 把一级分类和二级分类作为一个组合控件管理。
 * 它负责防止用户在 UI 上选出不匹配的分类组合，最终合法性仍由主进程仓储确认。
 * 当分类列表刷新导致当前分类不存在时，组件会回退到第一个可用分类，保证表单可继续提交。
 */

type Props = {
  categories: CategoryDefinition[];
  category?: string;
  subcategory?: string;
  onChange(category: string, subcategory: string): void;
};

export function CategorySelect({ categories, category, subcategory, onChange }: Props) {
  // 当前分类不存在时回退到第一个分类，兼容分类列表刷新后旧表单状态仍指向已删除分类的情况。
  const currentCategory = categories.find((item) => item.name === category) ?? categories[0];

  if (!currentCategory) {
    return null;
  }

  return (
    <Space.Compact block>
      <Select
        value={currentCategory.name}
        options={categories.map((item) => ({ label: item.name, value: item.name }))}
        onChange={(nextCategory) => {
          // 切换一级分类时同步选择该分类下第一个二级分类，避免形成不匹配的分类组合。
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
