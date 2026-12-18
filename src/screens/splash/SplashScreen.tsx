import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ensureValidToken } from '@/services/api/client';
import { selectIsLoggedIn, useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useSecurityStore } from '@/store/securityStore';
import { AppLogo } from '@/components/common/AppLogo';
import { WaveHeader } from '@/components/common/WaveHeader';
import { colors, spacing } from '@/theme';
import { delay } from '@/utils/delay';
import { waitForHydration } from '@/utils/hydration';

interface SplashStep {
  key: string;
  labelKey: string;
  run: () => Promise<void>;
}

/**
 * Các bước khởi động ứng dụng. Thêm/bớt bước tại đây
 * (VD: kiểm tra phiên bản, tải danh mục dùng chung, đồng bộ dữ liệu...).
 */
const STEPS: SplashStep[] = [
  {
    key: 'init',
    labelKey: 'splash.step1',
    run: async () => {
      await Promise.all([
        waitForHydration(useAuthStore as any),
        waitForHydration(useSettingsStore as any),
        waitForHydration(useSecurityStore as any),
      ]);
      // Đã đăng nhập từ trước + bật khóa ứng dụng -> khóa ngay khi mở app
      // (màn khóa hiện sau splash). Chưa đăng nhập: không hỏi, đăng nhập mới cũng không hỏi.
      if (selectIsLoggedIn(useAuthStore.getState())) {
        useSecurityStore.getState().lock();
      }
    },
  },
  {
    key: 'language',
    labelKey: 'splash.step2',
    run: () => useSettingsStore.getState().applyLanguage(),
  },
  {
    key: 'network',
    labelKey: 'splash.step3',
    run: async () => {
      // TODO: ping API / kiểm tra kết nối mạng thực tế
    },
  },
  {
    key: 'session',
    labelKey: 'splash.step4',
    // Token sắp/đã hết hạn -> refresh; server từ chối -> tự đăng xuất về Login.
    // Lỗi mạng: giữ phiên, request sau sẽ thử lại.
    run: () => ensureValidToken(),
  },
];

const MIN_STEP_DURATION = 450;
/** Một bước chạy quá lâu (mạng treo...) thì bỏ qua để không kẹt ở splash; bước đó vẫn chạy nền */
const MAX_STEP_DURATION = 8000;

const withTimeout = (task: Promise<void>, ms: number, key: string) =>
  Promise.race([
    task,
    delay(ms).then(() => {
      throw new Error(`timeout after ${ms}ms (${key})`);
    }),
  ]);
/** Chiều cao sóng mép trên (không tính thanh trạng thái) */
const SPLASH_WAVE_HEIGHT = 140;

interface Props {
  onFinish: () => void;
}

const SplashScreen: React.FC<Props> = ({ onFinish }) => {
  const { t } = useTranslation();
  const [stepIndex, setStepIndex] = useState(0);
  const [done, setDone] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  // Các bước chỉ chạy 1 lần khi mount: onFinish đổi (cha render lại) không được chạy lại từ đầu
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    let cancelled = false;
    (async () => {
      for (let i = 0; i < STEPS.length; i++) {
        if (cancelled) {
          return;
        }
        setStepIndex(i);
        try {
          await Promise.all([
            withTimeout(STEPS[i].run(), MAX_STEP_DURATION, STEPS[i].key),
            delay(MIN_STEP_DURATION),
          ]);
        } catch (e) {
          console.warn(`[Splash] step ${STEPS[i].key} failed`, e);
        }
        Animated.timing(progress, {
          toValue: (i + 1) / STEPS.length,
          duration: 250,
          easing: Easing.out(Easing.quad),
          useNativeDriver: false,
        }).start();
      }
      if (!cancelled) {
        setDone(true);
        await delay(300);
        onFinishRef.current();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [logoOpacity, logoScale, progress]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.container}>
      <WaveHeader height={SPLASH_WAVE_HEIGHT} />
      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: logoOpacity, transform: [{ scale: logoScale }] },
        ]}
      >
        <AppLogo width={200} />
        <Text style={styles.slogan}>{t('common.appSlogan')}</Text>
      </Animated.View>

      <View style={styles.bottom}>
        <View style={styles.dots}>
          {STEPS.map((s, i) => (
            <View
              key={s.key}
              style={[
                styles.dot,
                (i < stepIndex || done || i === stepIndex) && styles.dotActive,
              ]}
            />
          ))}
        </View>
        <View style={styles.track}>
          <Animated.View style={[styles.bar, { width }]} />
        </View>
        <Text style={styles.stepText}>
          {done ? t('splash.done') : t(STEPS[stepIndex].labelKey)}
        </Text>
        <Text style={styles.stepCounter}>
          {Math.min(stepIndex + 1, STEPS.length)}/{STEPS.length}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: { alignItems: 'center' },
  slogan: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: spacing.lg,
  },
  bottom: {
    position: 'absolute',
    bottom: 64,
    left: spacing.xxl,
    right: spacing.xxl,
    alignItems: 'center',
  },
  dots: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: { backgroundColor: colors.primary },
  track: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
  },
  bar: { height: '100%', backgroundColor: colors.primary },
  stepText: { color: colors.text, fontSize: 14, marginTop: spacing.md },
  stepCounter: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});

export default SplashScreen;
