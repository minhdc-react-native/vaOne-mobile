export const colors = {
  // Màu thương hiệu (--color-primary: #e11c2a)
  primary: '#E11C2A',
  primaryDark: '#B5121E', // trạng thái nhấn, header đậm
  primaryLight: '#FDECEE', // nền mục đang chọn, badge, ô icon
  // Viền ô nhập đang focus / thẻ đang chọn: đỏ nhạt hơn primary (~70%)
  primaryBorder: '#f57c84',
  secondary: '#1F2937', // xám đậm trung tính, đi kèm màu đỏ

  success: '#2E7D32',
  successLight: '#E8F5E9',
  // Đỏ đậm hơn primary để lỗi không bị lẫn với màu thương hiệu
  danger: '#A50E1A',
  dangerLight: '#FBE9EB',
  warning: '#ED6C02',
  warningLight: '#FFF3E0',
  info: '#1565C0',
  infoLight: '#E3F2FD',
  purple: '#6A1B9A',
  purpleLight: '#F3E5F5',

  // Xám trung tính (bỏ ánh xanh của bảng màu cũ cho hợp tông đỏ)
  background: '#F5F5F6',
  surface: '#FFFFFF',
  border: '#E2E2E5',
  divider: '#EFEFF1',

  text: '#1C1C1E',
  textSecondary: '#5F6168',
  textMuted: '#9C9EA5',
  textOnPrimary: '#FFFFFF',
} as const;

export type ColorKey = keyof typeof colors;
