import React, { memo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Delete } from '@/theme/icons';
import { colors } from '@/theme';
import { PIN_LENGTH } from '@/utils/pinUtils';

/** Kích thước theo chiều cao màn hình: máy thấp hơn 820pt (iPhone SE, mini, X…) dùng bản gọn */
export function usePinLayout() {
  const { height } = useWindowDimensions();
  const compact = height < 820;
  return {
    compact,
    keySize: compact ? 64 : 72,
    waveHeight: compact ? 90 : 140,
  };
}

export type PinTone = 'default' | 'error' | 'success';

/** Hàng chấm: số đã nhập / tổng số */
export const PinDots: React.FC<{ filled: number; tone?: PinTone }> = ({
  filled,
  tone = 'default',
}) => {
  const { t } = useTranslation();
  const fill =
    tone === 'success'
      ? colors.success
      : tone === 'error'
      ? colors.danger
      : colors.primary;
  return (
    <View
      style={styles.dots}
      accessible
      accessibilityLabel={t('security.pin.entered', {
        count: filled,
        length: PIN_LENGTH,
      })}
    >
      {Array.from({ length: PIN_LENGTH }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i < filled ? { backgroundColor: fill, borderColor: fill } : null,
          ]}
        />
      ))}
    </View>
  );
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

interface KeypadProps {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
  keySize: number;
}

/** Bàn phím số tròn 3 × 4 (ô trái dưới để trống, phải dưới là nút xóa) */
export const PinKeypad: React.FC<KeypadProps> = memo(
  ({ onDigit, onDelete, disabled, keySize }) => {
    const { t } = useTranslation();
    const size = {
      width: keySize,
      height: keySize,
      borderRadius: keySize / 2,
    };
    return (
      <View style={[styles.keypad, { width: keySize * 3 + KEY_GAP_X * 2 }]}>
        {KEYS.map((k, i) => {
          if (!k) {
            return <View key={i} style={size} />;
          }
          const isDel = k === 'del';
          return (
            <Pressable
              key={i}
              disabled={disabled}
              onPress={() => (isDel ? onDelete() : onDigit(k))}
              style={({ pressed }) => [
                styles.key,
                size,
                isDel && styles.keyGhost,
                pressed && styles.keyPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={isDel ? t('security.pin.delete') : k}
            >
              {isDel ? (
                <Delete size={26} color={colors.text} strokeWidth={1.8} />
              ) : (
                <Text style={styles.keyText}>{k}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    );
  },
);

const KEY_GAP_X = 28;
const KEY_GAP_Y = 14;

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: 16 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: KEY_GAP_X,
    rowGap: KEY_GAP_Y,
  },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  keyGhost: { backgroundColor: 'transparent' },
  keyPressed: { backgroundColor: colors.border },
  keyText: { fontSize: 28, fontWeight: '500', color: colors.text },
});
