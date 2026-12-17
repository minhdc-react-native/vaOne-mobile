import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WaveHeader } from '@/components/common/WaveHeader';
import { appPin } from '@/services/appPin';
import { LockKeyhole } from '@/theme/icons';
import { colors, spacing } from '@/theme';
import { PIN_LENGTH, isWeakPin } from '@/utils/pinUtils';
import { PinDots, PinKeypad, usePinLayout } from './PinPad';

type Step = 1 | 2;
type Problem = 'weak' | 'mismatch' | 'saveError' | null;

interface Props {
  visible: boolean;
  /** Đặt mới hay đổi mã (chỉ khác tiêu đề) */
  mode: 'create' | 'change';
  onClose: () => void;
  /** Đã lưu mã vào Keychain */
  onDone: () => void;
}

/**
 * Đặt / đổi mã PIN ứng dụng: nhập 2 lần. Từ chối mã dễ đoán (111111, 123456…);
 * 2 lần không khớp -> nhập lại từ đầu. Khớp -> lưu (đã băm) rồi gọi `onDone`.
 */
export const PinSetupDialog: React.FC<Props> = ({
  visible,
  mode,
  onClose,
  onDone,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { compact, keySize, waveHeight } = usePinLayout();
  const [step, setStep] = useState<Step>(1);
  const [pin, setPin] = useState('');
  const [problem, setProblem] = useState<Problem>(null);
  const [saving, setSaving] = useState(false);
  const first = useRef('');
  const pinRef = useRef('');

  const updatePin = useCallback((value: string) => {
    pinRef.current = value;
    setPin(value);
  }, []);

  // Mở lại -> bắt đầu từ bước 1
  useEffect(() => {
    if (visible) {
      first.current = '';
      updatePin('');
      setStep(1);
      setProblem(null);
      setSaving(false);
    }
  }, [visible, updatePin]);

  const complete = useCallback(
    async (value: string) => {
      if (step === 1) {
        updatePin('');
        if (isWeakPin(value)) {
          setProblem('weak');
          return;
        }
        first.current = value;
        setProblem(null);
        setStep(2);
        return;
      }
      if (value !== first.current) {
        first.current = '';
        updatePin('');
        setProblem('mismatch');
        setStep(1);
        return;
      }
      setSaving(true);
      try {
        await appPin.set(value);
        onDone();
      } catch {
        updatePin('');
        setProblem('saveError');
        setSaving(false);
      }
    },
    [step, onDone, updatePin],
  );

  const onDigit = useCallback(
    (d: string) => {
      if (saving || pinRef.current.length >= PIN_LENGTH) {
        return;
      }
      const next = pinRef.current + d;
      updatePin(next);
      if (next.length === PIN_LENGTH) {
        // Để chấm cuối kịp hiện rồi mới chuyển bước
        setTimeout(() => complete(next), 120);
      }
    },
    [saving, complete, updatePin],
  );

  const onDelete = useCallback(() => {
    updatePin(pinRef.current.slice(0, -1));
  }, [updatePin]);

  const close = () => {
    if (!saving) {
      onClose();
    }
  };

  const title =
    step === 2
      ? t('security.pin.confirmTitle')
      : mode === 'change'
      ? t('security.pin.changeTitle')
      : t('security.pin.createTitle');
  const subtitle =
    step === 2
      ? t('security.pin.confirmSub')
      : t('security.pin.createSub', { length: PIN_LENGTH });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: insets.top + waveHeight + spacing.sm,
            paddingBottom: insets.bottom + spacing.lg,
          },
        ]}
      >
        <WaveHeader height={waveHeight} />
        <View style={[styles.topBar, { top: insets.top }]}>
          <Pressable
            onPress={close}
            hitSlop={8}
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.topText}>{t('common.cancel')}</Text>
          </Pressable>
          <Text style={[styles.topText, styles.step]}>
            {t('security.pin.step', { step })}
          </Text>
        </View>

        <View style={[styles.icon, compact && styles.iconCompact]}>
          <LockKeyhole size={compact ? 24 : 30} color={colors.primaryDark} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={compact ? styles.dotsCompact : styles.dots}>
          <PinDots filled={pin.length} />
        </View>
        <Text
          style={styles.problem}
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
        >
          {problem ? t(`security.pin.${problem}`) : ''}
        </Text>
        <View style={styles.keypad}>
          <PinKeypad
            onDigit={onDigit}
            onDelete={onDelete}
            disabled={saving}
            keySize={keySize}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  topBar: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.lg,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cancel: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  pressed: { opacity: 0.6 },
  topText: { color: colors.textOnPrimary, fontSize: 16, fontWeight: '500' },
  step: { fontSize: 13, fontWeight: '600' },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCompact: { width: 52, height: 52, borderRadius: 26 },
  title: {
    marginTop: spacing.lg,
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  dots: { marginTop: spacing.xxl },
  dotsCompact: { marginTop: spacing.xl },
  problem: {
    minHeight: 40,
    marginTop: spacing.md,
    fontSize: 14,
    fontWeight: '600',
    color: colors.danger,
    textAlign: 'center',
  },
  keypad: { marginTop: spacing.sm },
});
