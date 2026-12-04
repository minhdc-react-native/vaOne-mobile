import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { ChevronDown, IconType, X } from '@/theme/icons';

/** Ô chọn trên form công cụ: icon + nhãn + giá trị, có nút ✕ khi đã chọn */
export const PickerField: React.FC<{
  icon: IconType;
  label: string;
  value: string;
  placeholder: boolean;
  onPress: () => void;
  onClear?: () => void;
  disabled?: boolean;
}> = ({
  icon: Icon,
  label,
  value,
  placeholder,
  onPress,
  onClear,
  disabled,
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [styles.field, pressed && styles.fieldPressed]}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <View style={styles.fieldIcon}>
      <Icon size={18} color={colors.primary} />
    </View>
    <View style={styles.flex}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text
        style={[styles.fieldValue, placeholder && styles.fieldPlaceholder]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
    {onClear ? (
      <Pressable onPress={onClear} hitSlop={10} disabled={disabled}>
        <X size={18} color={colors.textMuted} />
      </Pressable>
    ) : (
      <ChevronDown size={20} color={colors.textSecondary} />
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  fieldPressed: { backgroundColor: colors.divider },
  fieldIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: { fontSize: 12, color: colors.textMuted },
  fieldValue: { fontSize: 15, fontWeight: '600', color: colors.text },
  fieldPlaceholder: { fontWeight: '400', color: colors.textSecondary },
});
