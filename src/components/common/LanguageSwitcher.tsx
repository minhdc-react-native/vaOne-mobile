import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AppLanguage } from '@/i18n';
import { useSettingsStore } from '@/store/settingsStore';
import { colors, radius } from '@/theme';

const OPTIONS: { code: AppLanguage; label: string }[] = [
  { code: 'vi', label: 'VI' },
  { code: 'en', label: 'EN' },
];

const ITEM_W = 44;
const ITEM_H = 30;
const PAD = 3;

const indexOf = (lang: string) =>
  Math.max(
    0,
    OPTIONS.findIndex(o => o.code === lang),
  );

/**
 * Nút chuyển ngôn ngữ Việt / Anh.
 * Viên nền trượt bằng lò xo, chữ đổi màu mờ dần — chỉ dùng transform/opacity
 * (native driver) nên vẫn mượt khi cả app vẽ lại vì đổi ngôn ngữ.
 */
export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();
  const setLanguage = useSettingsStore(s => s.setLanguage);

  const current = indexOf(i18n.language);
  const pos = useRef(new Animated.Value(current)).current;
  const target = useRef(current);
  const press = useRef(new Animated.Value(1)).current;

  const animateTo = (index: number) => {
    if (target.current === index) return;
    target.current = index;
    Animated.spring(pos, {
      toValue: index,
      useNativeDriver: true,
      damping: 16,
      stiffness: 220,
      mass: 0.8,
    }).start();
  };

  // Đồng bộ khi ngôn ngữ đổi từ nơi khác (màn đăng nhập ↔ menu)
  useEffect(() => {
    animateTo(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const onSelect = (index: number) => {
    if (index === target.current) return;
    animateTo(index);
    // Cho hiệu ứng khởi động trước khi cả cây component vẽ lại theo ngôn ngữ mới
    requestAnimationFrame(() => setLanguage(OPTIONS[index].code));
  };

  const pressIn = () =>
    Animated.spring(press, {
      toValue: 0.94,
      useNativeDriver: true,
      speed: 40,
      bounciness: 0,
    }).start();
  const pressOut = () =>
    Animated.spring(press, {
      toValue: 1,
      useNativeDriver: true,
      speed: 20,
      bounciness: 10,
    }).start();

  const translateX = pos.interpolate({
    inputRange: [0, OPTIONS.length - 1],
    outputRange: [0, ITEM_W * (OPTIONS.length - 1)],
  });
  // Viên nền hơi giãn ngang khi đang trượt giữa 2 vị trí
  const stretch = pos.interpolate({
    inputRange: OPTIONS.flatMap((_, i) =>
      i < OPTIONS.length - 1 ? [i, i + 0.5] : [i],
    ),
    outputRange: OPTIONS.flatMap((_, i) =>
      i < OPTIONS.length - 1 ? [1, 1.18] : [1],
    ),
    extrapolate: 'clamp',
  });

  return (
    <Animated.View style={[styles.wrap, { transform: [{ scale: press }] }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          { transform: [{ translateX }, { scaleX: stretch }] },
        ]}
      />
      {OPTIONS.map((opt, i) => {
        const activeOpacity = pos.interpolate({
          inputRange: [i - 1, i, i + 1],
          outputRange: [0, 1, 0],
          extrapolate: 'clamp',
        });
        return (
          <Pressable
            key={opt.code}
            onPress={() => onSelect(i)}
            onPressIn={pressIn}
            onPressOut={pressOut}
            accessibilityRole="button"
            accessibilityState={{ selected: current === i }}
            accessibilityLabel={opt.label}
            hitSlop={4}
            style={styles.item}
          >
            <View>
              <Animated.Text style={styles.text}>{opt.label}</Animated.Text>
              <Animated.Text
                style={[
                  styles.text,
                  styles.textActive,
                  { opacity: activeOpacity },
                ]}
              >
                {opt.label}
              </Animated.Text>
            </View>
          </Pressable>
        );
      })}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    padding: PAD,
  },
  pill: {
    position: 'absolute',
    top: PAD,
    left: PAD,
    width: ITEM_W,
    height: ITEM_H,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  item: {
    width: ITEM_W,
    height: ITEM_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: 13, fontWeight: '600', color: colors.primary },
  textActive: {
    ...StyleSheet.absoluteFill,
    textAlign: 'center',
    color: colors.textOnPrimary,
  },
});
