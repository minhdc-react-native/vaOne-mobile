import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, type IconType } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';

interface Props {
  title: string;
  /** Không có icon -> chừa chỗ trống cho thẳng hàng (dòng con của dòng trên) */
  icon?: IconType;
  hint?: string;
  /** Giá trị đang chọn, hiện bên phải kèm mũi tên */
  value?: string;
  /** Nội dung bên phải (VD AppSwitch); có thì không hiện mũi tên */
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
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
}) => {
  const content = (
    <>
      <View style={styles.icon}>
        {Icon ? <Icon size={18} color={colors.textSecondary} /> : null}
      </View>
      <View style={styles.flex}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      {right ??
        (onPress ? <ChevronRight size={18} color={colors.textMuted} /> : null)}
    </>
  );
  const style = [styles.row, !last && styles.divider];
  return onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [...style, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
};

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
  pressed: { backgroundColor: colors.divider },
  icon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  title: { fontSize: 15, color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  value: { fontSize: 14, color: colors.textSecondary },
});
