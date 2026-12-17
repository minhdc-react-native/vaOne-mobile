import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, type IconType } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';

interface Props {
  title: string;
  /** Không có icon -> chừa chỗ trống cho thẳng hàng */
  icon?: IconType;
  hint?: string;
  /** Giá trị đang chọn, hiện bên phải kèm mũi tên */
  value?: string;
  /** Nội dung bên phải (VD AppSwitch); có thì không hiện mũi tên */
  right?: React.ReactNode;
  onPress?: () => void;
  /** Không kẻ đường phân cách dưới dòng (dòng cuối thẻ, hoặc dòng mẹ đang mở dòng con) */
  last?: boolean;
  /**
   * Dòng con của dòng mẹ ngay phía trên: thụt vào thẳng chữ dòng mẹ, có đường dẫn
   * dọc nối từ icon dòng mẹ. Đường phân cách giữa các dòng con chỉ kẻ từ chỗ thụt;
   * dòng con cuối nhóm truyền `groupEnd` để kẻ hết chiều ngang.
   */
  child?: boolean;
  groupEnd?: boolean;
}

/** Một dòng trong màn Cài đặt: icon + tiêu đề (+ gợi ý) + giá trị / công tắc / mũi tên */
export const SettingRow: React.FC<Props> = ({
  title,
  icon: Icon,
  hint,
  value,
  right,
  onPress,
  last,
  child,
  groupEnd,
}) => {
  const body = (
    <>
      {child ? (
        <View style={styles.childIcon}>
          {Icon ? <Icon size={16} color={colors.textSecondary} /> : null}
        </View>
      ) : (
        <View style={styles.icon}>
          {Icon ? <Icon size={18} color={colors.textSecondary} /> : null}
        </View>
      )}
      <View style={styles.flex}>
        <Text
          style={[styles.title, child && styles.childTitle]}
          numberOfLines={2}
        >
          {title}
        </Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {right ??
        (onPress ? <ChevronRight size={18} color={colors.textMuted} /> : null)}
    </>
  );

  const divider = !last;
  const style = child
    ? [styles.childRow, divider && groupEnd && styles.divider]
    : [styles.row, divider && styles.divider];
  // Nhấn: tô khối nền bo góc; dòng con chỉ tô phần nội dung, không tô cột đường dẫn
  const renderContent = (pressed: boolean) =>
    child ? (
      <>
        <View style={[styles.guide, groupEnd && styles.guideEnd]} />
        <View
          style={[
            styles.childBody,
            divider && !groupEnd && styles.divider,
          ]}
        >
          {pressed ? <View style={styles.pressedBg} /> : null}
          {body}
        </View>
      </>
    ) : (
      <>
        {pressed ? <View style={[styles.pressedBg, styles.rowPressed]} /> : null}
        {body}
      </>
    );

  return onPress ? (
    <Pressable
      onPress={onPress}
      style={style}
      accessibilityRole="button"
    >
      {({ pressed }) => renderContent(pressed)}
    </Pressable>
  ) : (
    <View style={style}>{renderContent(false)}</View>
  );
};

const ICON_BOX = 32;
const GUIDE_WIDTH = 2;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  icon: {
    width: ICON_BOX,
    height: ICON_BOX,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  title: { fontSize: 15, color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  value: { fontSize: 14, color: colors.textSecondary },

  // Dòng con: đường dẫn dọc nằm giữa cột icon dòng mẹ, nội dung thẳng chữ dòng mẹ
  childRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingLeft: spacing.md + (ICON_BOX - GUIDE_WIDTH) / 2,
  },
  guide: {
    width: GUIDE_WIDTH,
    borderRadius: GUIDE_WIDTH / 2,
    backgroundColor: colors.border,
    marginRight: (ICON_BOX - GUIDE_WIDTH) / 2 + spacing.md - spacing.sm,
  },
  // Dòng con cuối: đường dẫn dừng giữa dòng
  guideEnd: { marginBottom: 24 },
  childBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingLeft: spacing.sm,
    paddingRight: spacing.md,
    paddingVertical: spacing.sm,
  },
  // Nền khi nhấn: bo góc, cách mép trên / dưới / phải để không dính đường phân cách
  pressedBg: {
    position: 'absolute',
    top: spacing.xs,
    bottom: spacing.xs,
    left: 0,
    right: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.divider,
  },
  rowPressed: { left: spacing.sm },
  childIcon: { width: 18, alignItems: 'center' },
  childTitle: { fontSize: 14 },
});
