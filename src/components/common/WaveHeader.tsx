import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { WaveLayerShape, wavePath, waveLayout } from '@/utils/waveUtils';

/**
 * Sóng màu thương hiệu ở mép trên màn hình (phương án D: 3 lớp trôi ngang).
 *
 * - Đặt làm con đầu tiên của view gốc (nền sáng); tự phủ cả vùng thanh trạng
 *   thái → màn dùng nó đặt `statusBarStyle: 'light'`.
 * - Không nhận chạm (`pointerEvents: 'none'`), nội dung đè lên trên bình thường.
 * - Chuyển động: mỗi lớp là SVG rộng 2 chu kỳ, chỉ dịch `translateX` bằng
 *   native driver → không re-render JS. Tắt khi người dùng bật "Giảm chuyển động".
 */

interface WaveLayerDef extends WaveLayerShape {
  opacity: number;
  /** Thời gian trôi hết 1 chu kỳ (ms) */
  duration: number;
  reverse?: boolean;
}

/** Sau → trước. Tỉ lệ lấy từ bản thiết kế (khung 390 × 190). */
const LAYERS: WaveLayerDef[] = [
  { base: 0.79, amp: 0.17, opacity: 0.16, duration: 16000, reverse: true },
  { base: 0.705, amp: -0.14, opacity: 0.3, duration: 12000 },
  { base: 0.59, amp: 0.15, opacity: 1, duration: 9000 },
];

interface Props {
  /** Chiều cao phần sóng tính từ dưới thanh trạng thái (pt). Mặc định 120. */
  height?: number;
  /**
   * Biên độ sóng lớp trước (pt), độc lập với chiều cao: sóng neo ở mép dưới,
   * phần trên là màu đặc. Không truyền → 15% chiều cao tổng (như bản thiết kế).
   * Tối đa ~28% chiều cao tổng (đỉnh sóng không vượt mép trên).
   */
  amplitude?: number;
  /** Cộng thêm vùng an toàn phía trên (tai thỏ / thanh trạng thái). Mặc định true. */
  includeSafeArea?: boolean;
  /** Cho sóng trôi. Mặc định true (vẫn tắt nếu hệ thống bật Giảm chuyển động). */
  animated?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => {
      if (alive) {
        setReduce(v);
      }
    });
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduce,
    );
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

interface LayerProps {
  def: WaveLayerDef;
  /** Đường giữa sóng (pt) */
  baseY: number;
  /** Biên độ (pt) */
  amp: number;
  width: number;
  height: number;
  color: string;
  animated: boolean;
}

const WaveLayer = memo(
  ({ def, baseY, amp, width, height, color, animated }: LayerProps) => {
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      progress.setValue(0);
      if (!animated) {
        return;
      }
      const loop = Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration: def.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      loop.start();
      return () => loop.stop();
    }, [animated, def.duration, progress]);

    const translateX = progress.interpolate({
      inputRange: [0, 1],
      outputRange: def.reverse ? [-width, 0] : [0, -width],
    });

    const d = useMemo(
      () => wavePath(width, baseY, amp, 2),
      [width, baseY, amp],
    );

    return (
      <Animated.View
        style={[
          styles.layer,
          { width: width * 2, height, transform: [{ translateX }] },
        ]}
      >
        <Svg width={width * 2} height={height}>
          <Path d={d} fill={color} fillOpacity={def.opacity} />
        </Svg>
      </Animated.View>
    );
  },
);

export const WaveHeader: React.FC<Props> = ({
  height = 120,
  amplitude,
  includeSafeArea = true,
  animated = true,
  color = colors.primary,
  style,
}) => {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const total = height + (includeSafeArea ? insets.top : 0);
  const moving = animated && !reduceMotion;
  const layout = useMemo(
    () => waveLayout(total, LAYERS, amplitude),
    [total, amplitude],
  );

  return (
    <View
      style={[styles.wrap, { height: total }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {LAYERS.map((def, i) => (
        <WaveLayer
          key={i}
          def={def}
          baseY={layout[i].baseY}
          amp={layout[i].amp}
          width={width}
          height={total}
          color={color}
          animated={moving}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  layer: { position: 'absolute', top: 0, left: 0 },
});
