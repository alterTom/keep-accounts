import { Select } from 'antd';
import type { PaymentMethod } from '../../shared/types';

const paymentMethods: PaymentMethod[] = ['微信', '支付宝', '银行卡', '现金', '其他'];

type Props = {
  value?: PaymentMethod;
  onChange(value: PaymentMethod): void;
};

export function PaymentMethodSelect({ value = '微信', onChange }: Props) {
  return <Select value={value} options={paymentMethods.map((item) => ({ label: item, value: item }))} onChange={onChange} />;
}
