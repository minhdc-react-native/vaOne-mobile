import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { colors, radius, spacing } from '@/theme';

export interface SegmentedTab {
  key: string;
  label: string;
}

interface Props {
  tabs: SegmentedTab[];
  index: number;
  onChange: (index: number) => void;
  style?: StyleProp<ViewStyle>;
}

const PAD = 3;

/**
 * Thanh tab dạng segmented: nền xám, "viên" trắng trượt tới tab đang chọn
 * (spring, native driver). Chiều rộng mỗi tab = (rộng khung - 2·PAD) / số tab,
 * đo bằng onLayout; trước khi đo xong viên trắng bị ẩn để không nháy sai chỗ.
 */
export const SegmentedTabs: React.FC<Props> = memo(
  ({ tabs, index, onChange, style }) => {
    const [width, setWidth] = useState(0);
    const progress = useRef(new Animated.Value(index)).current;
    const segment = tabs.length ? (width - PAD * 2) / tabs.length : 0;

    useEffect(() => {
      Animated.spring(progress, {
        toValue: index,
        useNativeDriver: true,
        speed: 18,
        bounciness: 6,
      }).start();
    }, [index, progress]);

    const translateX = useMemo(
      () => Animated.multiply(progress, segment),
      [progress, segment],
    );

    const onLayout = (e: LayoutChangeEvent) =>
      setWidth(e.nativeEvent.layout.width);

    return (
      <View
        style={[styles.container, style]}
        onLayout={onLayout}
        accessibilityRole="tablist"
      >
        {width > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              { width: segment, transform: [{ translateX }] },
            ]}
          />
        ) : null}
        {tabs.map((tab, i) => {
          const active = i === index;
          return (
            <Pressable
              key={tab.key}
              onPress={() => !active && onChange(i)}
              style={styles.tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text
                style={[styles.text, active && styles.textActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: PAD,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  indicator: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  text: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },
  textActive: { color: colors.primaryDark, fontWeight: '700' },
});
