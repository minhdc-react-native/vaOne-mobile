import React, { memo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { ImageIcon, ImageOff } from '@/theme/icons';
import { useFileImageSource, useFileSvg } from '@/services/fileService';

interface Props {
  /** Id tệp trên server; không có -> hiện ô trống có icon ảnh */
  fileId?: string | null;
  style?: StyleProp<ViewStyle>;
  resizeMode?: 'cover' | 'contain';
  /** Kích thước icon ô trống / lỗi */
  iconSize?: number;
  /** Nền tối (trình xem toàn màn hình) */
  dark?: boolean;
}

/** resizeMode của Image -> preserveAspectRatio của SVG */
const SVG_FIT = { cover: 'xMidYMid slice', contain: 'xMidYMid meet' } as const;

/**
 * Tệp đã tải xong trong phiên. Mở lại màn: ảnh lấy từ cache của `Image` nhưng
 * iOS không luôn bắn đủ cặp onLoadStart / onLoadEnd (VD token đổi -> `source`
 * đổi) -> không dựa vào sự kiện để bật vòng xoay, chỉ hiện khi chưa từng tải xong.
 */
const loadedFiles = new Set<string>();

/**
 * Ảnh tải từ server theo id tệp (web: ImagePreviewGrid / useFile).
 * - PNG / JPG / WebP / GIF: `Image` của RN (tự cache).
 * - SVG: `Image` không vẽ được -> báo lỗi -> tải mã SVG (kèm xác thực) và vẽ
 *   bằng `SvgXml` (react-native-svg, đã có sẵn cho icon). Ảnh thường không tốn
 *   thêm request nào.
 * Đang tải: vòng xoay; tệp hỏng / không có quyền: icon ảnh hỏng.
 */
export const FileImage = memo<Props>(
  ({ fileId, style, resizeMode = 'cover', iconSize = 20, dark }) => {
    const source = useFileImageSource(fileId);
    /** fileId vừa tải xong (kể cả lỗi) ở lần mount này */
    const [doneId, setDoneId] = useState<string | null>(null);
    const loading = !!fileId && doneId !== fileId && !loadedFiles.has(fileId);
    const [imageFailed, setImageFailed] = useState(false);
    const svg = useFileSvg(fileId, imageFailed);
    const iconColor = dark ? colors.textMuted : colors.border;

    const renderContent = () => {
      if (!source) {
        return <ImageIcon size={iconSize} color={iconColor} />;
      }
      if (!imageFailed) {
        return (
          <Image
            source={source}
            style={StyleSheet.absoluteFill}
            resizeMode={resizeMode}
            onLoad={() => {
              if (fileId) {
                loadedFiles.add(fileId);
              }
            }}
            onLoadEnd={() => setDoneId(fileId ?? null)}
            onError={() => setImageFailed(true)}
          />
        );
      }
      if (svg.data) {
        return (
          <SvgXml
            xml={svg.data}
            width="100%"
            height="100%"
            preserveAspectRatio={SVG_FIT[resizeMode]}
          />
        );
      }
      return svg.isLoading ? null : (
        <ImageOff size={iconSize} color={iconColor} />
      );
    };

    const busy = !!source && (imageFailed ? svg.isLoading : loading);

    return (
      <View style={[styles.box, dark && styles.dark, style]}>
        {renderContent()}
        {busy ? (
          <ActivityIndicator
            style={styles.spinner}
            size="small"
            color={dark ? colors.textOnPrimary : colors.primary}
          />
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  dark: { backgroundColor: 'transparent' },
  spinner: { position: 'absolute' },
});
