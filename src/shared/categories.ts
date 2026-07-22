import type { CategoryDefinition, CategoryInput, CategoryItem, CategoryType } from './types';

export type { CategoryDefinition, CategoryInput, CategoryItem, CategoryType };

/**
 * categories.ts 保存渲染进程需要了解的默认分类和分类聚合工具。
 * 默认分类用于新建数据库的内置分类语义，也用于前端在没有动态分类时的兜底校验。
 * 用户自建分类来自数据库，因此 UI 下拉展示时必须用 groupCategoryItems 对扁平行做聚合。
 */

// 默认分类是新数据库初始化和前端兜底校验的共同来源，改动会影响历史分类语义。
export const defaultCategories: CategoryDefinition[] = [
  { name: '餐饮', children: ['早餐', '午餐', '晚餐', '饮料咖啡', '零食水果', '外卖', '聚餐'] },
  { name: '交通', children: ['公交地铁', '打车网约车', '火车高铁', '飞机', '加油充电', '停车过路费', '车辆保养'] },
  { name: '居家生活', children: ['房租房贷', '水电燃气', '物业管理', '日用品', '家具家电', '维修清洁'] },
  { name: '购物', children: ['服饰鞋包', '数码电子', '美妆个护', '家居用品', '网购其他'] },
  { name: '娱乐休闲', children: ['电影演出', '游戏', '会员订阅', '旅游', '运动健身', '兴趣爱好'] },
  { name: '医疗健康', children: ['药品', '门诊挂号', '检查治疗', '保健品', '保险'] },
  { name: '学习成长', children: ['书籍', '课程培训', '考试认证', '文具工具'] },
  { name: '人情社交', children: ['礼物', '红包', '请客', '婚丧嫁娶'] },
  { name: '子女家庭', children: ['子女教育', '玩具用品', '老人赡养', '宠物'] },
  { name: '其他', children: ['未分类', '临时支出', '其他'] },
];

export const categories = defaultCategories;

// 将数据库扁平分类行聚合成级联下拉结构，保留数据库返回顺序以匹配管理界面展示。
export const groupCategoryItems = (items: CategoryItem[]): CategoryDefinition[] => {
  const grouped = new Map<string, string[]>();
  for (const item of items) {
    grouped.set(item.name, [...(grouped.get(item.name) ?? []), item.subcategory]);
  }
  return Array.from(grouped, ([name, children]) => ({ name, children }));
};

export const isValidCategoryPair = (category: string, subcategory: string) => {
  // 该工具只校验内置默认分类；动态自建分类由主进程仓储按数据库状态校验。
  return defaultCategories.some((item) => item.name === category && item.children.includes(subcategory));
};
