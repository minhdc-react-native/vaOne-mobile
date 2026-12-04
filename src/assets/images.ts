/**
 * Khai báo ảnh tĩnh tập trung một chỗ.
 * Để ảnh nét trên màn hình Retina, đặt thêm bản @2x/@3x cùng thư mục
 * (VD: LogoVacom@2x.png, LogoVacom@3x.png) — Metro tự chọn đúng bản.
 */
export const images = {
  logo: require('./LogoVacom.png'),
};

/** Tỉ lệ rộng/cao của logo gốc (135 x 44) */
export const LOGO_ASPECT_RATIO = 135 / 44;
