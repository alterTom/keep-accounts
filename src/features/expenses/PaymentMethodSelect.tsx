import { Select } from 'antd';
import type { PaymentMethod } from '../../shared/types';

/**
 * PaymentMethodSelect 封装支付方式白名单。
 * 选项和后端 paymentMethods 枚举必须保持一致，否则用户可能在 UI 选择到无法保存的值。
 * 默认值使用“微信”，匹配新增支出表单的默认支付方式。
 */

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

type Props = {
  value?: PaymentMethod;
  onChange(value: PaymentMethod): void;
};

export function PaymentMethodSelect({ value = '微信', onChange }: Props) {
  // 支付方式选项与后端白名单保持一致，避免渲染进程提交无法保存的支付方式。
  return <Select value={value} options={paymentMethods.map((item) => ({ label: item, value: item }))} onChange={onChange} />;
}
