import React, { useCallback, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { colors, radius, spacing } from '@/theme';
import { X } from '@/theme/icons';
import { FileImage } from './FileImage';

interface Props {
  /** Id tệp ảnh (web lưu dạng "id1;id2" — tách bằng parseFileIds) */
  fileIds: string[];
  /** Cạnh ô thumbnail */
  size?: number;
  /** Co ảnh thumbnail (logo: `contain` để không bị cắt) */
  resizeMode?: 'cover' | 'contain';
}

/**
 * Hình ảnh chỉ xem (web: features/categories/product/form/imageProduct.tsx —
 * ImageUploadMulti; mobile bỏ phần tải lên / xóa ảnh).
 * Hàng thumbnail; chạm -> xem toàn màn hình, vuốt ngang qua lại giữa các ảnh.
 * Ít ảnh (web giới hạn 3–10) nên hàng thumbnail dùng ScrollView ngang.
 */
export const ImageGallery: React.FC<Props> = ({
  fileIds,
  size = 96,
  resizeMode = 'cover',
}) => {
  const [viewIndex, setViewIndex] = useState<number | null>(null);

  if (!fileIds.length) {
    return null;
  }
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.thumbs}
      >
        {fileIds.map((id, i) => (
          <Pressable
            key={id}
            onPress={() => setViewIndex(i)}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <FileImage
              fileId={id}
              style={[styles.thumb, { width: size, height: size }]}
              iconSize={size / 3}
              resizeMode={resizeMode}
            />
          </Pressable>
        ))}
      </ScrollView>
      <ImageViewer
        fileIds={fileIds}
        index={viewIndex}
        onClose={() => setViewIndex(null)}
      />
    </>
  );
};

/** Xem ảnh toàn màn hình: nền tối hiện dần, vuốt ngang chuyển ảnh */
const ImageViewer: React.FC<{
  fileIds: string[];
  index: number | null;
  onClose: () => void;
}> = ({ fileIds, index, onClose }) => {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(0);

  const renderItem: ListRenderItem<string> = useCallback(
    ({ item }) => (
      <FileImage
        fileId={item}
        style={{ width, height }}
        resizeMode="contain"
        iconSize={48}
        dark
      />
    ),
    [height, width],
  );

  return (
    <Modal
      visible={index !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onShow={() => setCurrent(index ?? 0)}
      onRequestClose={onClose}
    >
      <View style={styles.viewer}>
        {index !== null ? (
          <FlatList
            data={fileIds}
            keyExtractor={id => id}
            renderItem={renderItem}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            onMomentumScrollEnd={e =>
              setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))
            }
          />
        ) : null}
        <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm }]}>
          <Text style={styles.counter}>
            {fileIds.length > 1
              ? t('common.imageCounter', {
                  index: current + 1,
                  total: fileIds.length,
                })
              : ''}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={styles.close}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <X size={22} color={colors.textOnPrimary} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  thumbs: { gap: spacing.sm },
  thumb: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  counter: { color: colors.textOnPrimary, fontSize: 15, fontWeight: '600' },
  close: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
});
