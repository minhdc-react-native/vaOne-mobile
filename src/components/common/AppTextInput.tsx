import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { CircleAlert, Eye, EyeOff, IconType } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';

/** Chiều cao nhãn lỗi; lấn xuống dưới ô một nửa — phải ≤ 2 × marginBottom của container */
const ERROR_BADGE_HEIGHT = 18;

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  icon?: IconType;
  isPassword?: boolean;
  /** Hiện dấu * cạnh nhãn */
  required?: boolean;
}

export const AppTextInput: React.FC<Props> = ({
  label,
  error,
  icon: Icon,
  isPassword,
  required,
  style,
  ...rest
}) => {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View style={styles.field}>
        <View
          style={[
            styles.inputWrap,
            rest.multiline && styles.multilineWrap,
            focused && styles.focused,
            !!error && styles.errorBorder,
          ]}
        >
          {Icon ? <Icon size={18} color={colors.textMuted} /> : null}
          <TextInput
            placeholderTextColor={colors.textMuted}
            secureTextEntry={isPassword && hidden}
            autoCapitalize="none"
            autoCorrect={false}
            {...rest}
            // Đặt sau {...rest} để onFocus/onBlur truyền vào không ghi đè trạng thái viền
            onFocus={e => {
              setFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={e => {
              setFocused(false);
              rest.onBlur?.(e);
            }}
            style={[styles.input, rest.multiline && styles.multiline, style]}
          />
          {isPassword ? (
            <Pressable onPress={() => setHidden(h => !h)} hitSlop={10}>
              {hidden ? (
                <EyeOff size={18} color={colors.textMuted} />
              ) : (
                <Eye size={18} color={colors.textMuted} />
              )}
            </Pressable>
          ) : null}
        </View>
        {/* Lỗi đè lên mép viền dưới, căn phải: không chiếm chỗ trong layout,
          chỉ lấn xuống nửa chiều cao (9px) — nằm gọn trong marginBottom 16px */}
        {error ? (
          <View
            style={styles.errorBadge}
            pointerEvents="none"
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <CircleAlert size={11} color={colors.danger} strokeWidth={2.5} />
            <Text style={styles.errorText} numberOfLines={1}>
              {error}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginBottom: spacing.lg },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs + 2,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  multilineWrap: {
    height: undefined,
    minHeight: 96,
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  required: { color: colors.danger },
  focused: { borderColor: colors.primaryBorder },
  errorBorder: { borderColor: colors.danger },
  input: { flex: 1, fontSize: 15, color: colors.text, paddingVertical: 0 },
  field: { position: 'relative' },
  errorBadge: {
    position: 'absolute',
    right: spacing.md,
    bottom: -ERROR_BADGE_HEIGHT / 2,
    maxWidth: '75%',
    height: ERROR_BADGE_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  errorText: {
    flexShrink: 1,
    color: colors.danger,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
});
