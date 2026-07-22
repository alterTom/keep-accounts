import type { CategoryDefinition, CategoryInput, CategoryItem, CategoryType } from './shared-types.js';

export type { CategoryDefinition, CategoryInput, CategoryItem, CategoryType };

/**
 * categories.ts 是主进程默认分类种子数据来源。
 * 仓储层启动时会用这些分类执行 INSERT OR IGNORE，确保首次安装和版本升级都能补齐内置分类。
 * 默认分类名称会写入历史支出流水，随意改名会改变历史账务语义，因此变更前需要迁移策略。
 */

// 默认分类是数据库首次初始化的种子数据；名称变更会影响已有历史流水的分类含义。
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

// 该默认分类校验仅用于内置分类判断；用户自建分类的合法性由数据库仓储实时查询。
export const isValidCategoryPair = (category: string, subcategory: string) => {
  return defaultCategories.some((item) => item.name === category && item.children.includes(subcategory));
};
