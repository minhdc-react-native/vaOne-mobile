import React from 'react';
import { Image, StyleProp, ImageStyle } from 'react-native';
import { images, LOGO_ASPECT_RATIO } from '@/assets/images';

interface Props {
  /** Chiều rộng hiển thị (pt). Chiều cao tự tính theo tỉ lệ logo. */
  width?: number;
  style?: StyleProp<ImageStyle>;
}

export const AppLogo: React.FC<Props> = ({ width = 160, style }) => (
  <Image
    source={images.logo}
    style={[{ width, height: width / LOGO_ASPECT_RATIO }, style]}
    resizeMode="contain"
    accessibilityRole="image"
    accessibilityLabel="VACOM"
  />
);
