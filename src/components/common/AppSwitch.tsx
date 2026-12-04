import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { colors } from '@/theme';

interface Props {
  value: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

const TRACK_W = 40;
const TRACK_H = 24;
const PAD = 2;
const THUMB = TRACK_H - PAD * 2;

/**
 * Công tắc gọn (40×24) thay cho `Switch` native (iOS cố định 51×31,
 * không đổi kích thước được; scale thì vẫn chiếm chỗ cũ).
 * Hiển thị giống nhau trên iOS / Android, animation chạy bằng native driver.
 */
export const AppSwitch: React.FC<Props> = ({
  value,
  onValueChange,
  disabled,
  accessibilityLabel,
}) => {
  const progress = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [value, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TRACK_W - THUMB - PAD * 2],
  });

  return (
    <Pressable
      onPress={() => onValueChange?.(!value)}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
      style={disabled && styles.disabled}
    >
      <View style={styles.track}>
        {/* Lớp màu "bật" hiện dần bằng opacity (native driver không animate được màu) */}
        <Animated.View style={[styles.trackOn, { opacity: progress }]} />
        <Animated.View
          style={[styles.thumb, { transform: [{ translateX }] }]}
        />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  disabled: { opacity: 0.5 },
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    padding: PAD,
    backgroundColor: colors.border,
    justifyContent: 'center',
  },
  trackOn: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: TRACK_H / 2,
    backgroundColor: colors.primary,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
