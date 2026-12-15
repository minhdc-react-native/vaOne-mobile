import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useTranslation } from 'react-i18next';
import { colors, spacing } from '@/theme';
import { Eye, IconType, Pencil, Trash2 } from '@/theme/icons';

export interface SwipeAction<T> {
  key: string;
  label: string;
  icon: IconType;
  /** Màu nền nút */
  color: string;
  onPress: (item: T) => void;
}

/** Dòng đang mở: mở dòng khác hoặc cuộn danh sách thì đóng dòng này */
let openRow: SwipeableMethods | null = null;

/** Đóng dòng đang mở (gắn vào `onScrollBeginDrag` của danh sách) */
export const closeOpenSwipeRow = () => {
  openRow?.close();
  openRow = null;
};

interface Props<T> {
  item: T;
  /** Nút hiện ra khi vuốt sang trái, xếp trái → phải. Rỗng = không vuốt được */
  actions: SwipeAction<T>[];
  /** Tắt vuốt (VD: dòng đang xóa) */
  enabled?: boolean;
  /** Style khung ngoài (margin, bo góc — khung luôn `overflow: hidden`) */
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  hiddenText?: boolean
}

/**
 * Dòng danh sách vuốt sang trái để hiện thao tác (Xem / Sửa / Xóa...).
 * Dùng `ReanimatedSwipeable` của gesture-handler: cử chỉ + animation chạy trên UI thread,
 * cùng hệ cử chỉ với drawer nên không tranh nhau. Chạm vào dòng vẫn do `children` xử lý.
 */
export function SwipeableRow<T>({
  item,
  actions,
  enabled = true,
  style,
  children,
  hiddenText,
}: Props<T>) {
  const ref = useRef<SwipeableMethods>(null);

  useEffect(
    () => () => {
      if (openRow && openRow === ref.current) {
        openRow = null;
      }
    },
    [],
  );

  const closeOthers = useCallback(() => {
    if (openRow && openRow !== ref.current) {
      openRow.close();
    }
    openRow = ref.current;
  }, []);

  const onClose = useCallback(() => {
    if (openRow === ref.current) {
      openRow = null;
    }
  }, []);

  // Khung bo góc: nút thứ nhất kéo dài thêm `inset` sang trái, nằm dưới góc bo của dòng.
  // Margin âm làm `ReanimatedSwipeable` đo độ rộng nút ít hơn `inset` → dòng dừng lại đè lên
  // nút một khoảng bằng bán kính bo góc, góc bo không lộ khe trống.
  const inset = Number(StyleSheet.flatten(style)?.borderRadius) || 0;

  const renderRightActions = useCallback(
    () => (
      <View style={[styles.actions, inset > 0 && { marginLeft: -inset }]}>
        {actions.map((a, i) => {
          const Icon = a.icon;
          return (
            <Pressable
              key={a.key}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              onPress={() => {
                ref.current?.close();
                a.onPress(item);
              }}
              style={({ pressed }) => [
                styles.action,
                { backgroundColor: a.color },
                i === 0 &&
                inset > 0 && {
                  width: ACTION_WIDTH + inset,
                  paddingLeft: inset,
                },
                pressed && styles.pressed,
              ]}
            >
              <Icon size={20} color={colors.textOnPrimary} />
              {!hiddenText && <Text style={styles.label} numberOfLines={1}>
                {a.label}
              </Text>}
            </Pressable>
          );
        })}
      </View>
    ),
    [actions, inset, item, hiddenText],
  );

  if (!actions.length) {
    return <View style={style}>{children}</View>;
  }

  return (
    <ReanimatedSwipeable
      ref={ref}
      enabled={enabled}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      containerStyle={style}
      renderRightActions={renderRightActions}
      onSwipeableOpenStartDrag={closeOthers}
      onSwipeableWillOpen={closeOthers}
      onSwipeableClose={onClose}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

/**
 * Tạo danh sách nút vuốt chuẩn Xem / Sửa / Xóa (bỏ nút không truyền handler —
 * truyền `undefined` khi không có quyền). Kết quả được memo để dòng `memo` không render lại.
 */
export const useSwipeActions = <T,>({
  view,
  edit,
  remove,
}: {
  view?: (item: T) => void;
  edit?: (item: T) => void;
  remove?: (item: T) => void;
}): SwipeAction<T>[] => {
  const { t } = useTranslation();
  return useMemo(() => {
    const list: SwipeAction<T>[] = [];
    if (view) {
      list.push({
        key: 'view',
        label: t('common.swipe.view'),
        icon: Eye,
        color: colors.info,
        onPress: view,
      });
    }
    if (edit) {
      list.push({
        key: 'edit',
        label: t('common.swipe.edit'),
        icon: Pencil,
        color: colors.warning,
        onPress: edit,
      });
    }
    if (remove) {
      list.push({
        key: 'delete',
        label: t('common.swipe.delete'),
        icon: Trash2,
        color: colors.danger,
        onPress: remove,
      });
    }
    return list;
  }, [edit, remove, t, view]);
};

const ACTION_WIDTH = 72;

const styles = StyleSheet.create({
  actions: { flexDirection: 'row' },
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pressed: { opacity: 0.8 },
  label: { fontSize: 12, fontWeight: '600', color: colors.textOnPrimary },
});
