import { describe, expect, it } from 'vitest';
import { defaultCategories, groupCategoryItems, isValidCategoryPair, type CategoryItem } from './categories';

const createCategoryItem = (overrides: Partial<CategoryItem>): CategoryItem => ({
  id: 1,
  name: '餐饮',
  subcategory: '午餐',
  type: 'default',
  createdAt: '2026-07-16T00:00:00.000Z',
  updatedAt: '2026-07-16T00:00:00.000Z',
  ...overrides,
});

describe('分类工具', () => {
  it('按一级分类聚合二级分类并保持插入顺序', () => {
    const items: CategoryItem[] = [
      createCategoryItem({ id: 1, name: '餐饮', subcategory: '早餐' }),
      createCategoryItem({ id: 2, name: '交通', subcategory: '公交地铁' }),
      createCategoryItem({ id: 3, name: '餐饮', subcategory: '午餐' }),
    ];

    expect(groupCategoryItems(items)).toEqual([
      { name: '餐饮', children: ['早餐', '午餐'] },
      { name: '交通', children: ['公交地铁'] },
    ]);
  });

  it('空分类列表返回空聚合结果', () => {
    expect(groupCategoryItems([])).toEqual([]);
  });

  it('接受默认分类中的合法一级和二级分类组合', () => {
    expect(isValidCategoryPair('餐饮', '午餐')).toBe(true);
  });

  it('拒绝不存在或不匹配的分类组合', () => {
    expect(isValidCategoryPair('餐饮', '公交地铁')).toBe(false);
    expect(isValidCategoryPair('不存在', '午餐')).toBe(false);
  });

  it('默认分类包含未分类兜底项', () => {
    expect(defaultCategories).toContainEqual({ name: '其他', children: ['未分类', '临时支出', '其他'] });
  });
});
