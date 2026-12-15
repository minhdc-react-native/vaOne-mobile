import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  DimensionValue,
  Easing,
  LayoutChangeEvent,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { X } from '@/theme/icons';
import { colors, radius, spacing } from '@/theme';
import { YearSelect } from './YearSelect';

interface Props {
  visible: boolean;
  onClose: () => void;
  withYearSelect?: boolean;
  title?: string;
  /** Chiều cao tối đa của bảng (mặc định 70% màn hình) */
  maxHeight?: DimensionValue;
  children: React.ReactNode;
}

const OPEN_MS = 260;
const CLOSE_MS = 200;
/** Kéo quá tỉ lệ này của chiều cao bảng thì đóng */
const CLOSE_RATIO = 0.3;
/** Vuốt nhanh hơn (px/ms) thì đóng dù kéo chưa xa */
const CLOSE_VELOCITY = 0.5;

/**
 * Các bảng đang mở, bảng mở sau ở cuối. Chỉ bảng trên cùng nhận cử chỉ kéo.
 *
 * Cần vì Modal chỉ tách lớp native, còn hệ thống nhận chạm (responder) của JS đi
 * theo cây React: bảng con mở từ trong bảng cha (VD `YearSelect` đặt ở tiêu đề)
 * vẫn là con của vùng kéo bảng cha → bảng cha giành cú kéo ở pha capture (kể cả
 * khi đang cuộn danh sách trong bảng con) và bị kéo đóng theo.
 */
const openSheets: number[] = [];
let nextSheetId = 1;
const isTopSheet = (id: number) => openSheets[openSheets.length - 1] === id;
const removeSheet = (id: number) => {
  const i = openSheets.indexOf(id);
  if (i >= 0) {
    openSheets.splice(i, 1);
  }
};

/**
 * Bảng trượt từ dưới lên, dùng chung cho các modal chọn / lọc.
 *
 * Không dùng `animationType="slide"` của Modal vì nó trượt cả lớp nền mờ.
 * Ở đây nền mờ phủ toàn màn hình hiện dần tại chỗ, chỉ phần bảng trượt lên;
 * khi đóng chạy ngược lại rồi mới gỡ Modal.
 *
 * Kéo thanh kéo / tiêu đề xuống để đóng (vùng danh sách bên dưới vẫn cuộn
 * bình thường); buông tay khi chưa đủ xa thì bảng bật về chỗ cũ.
 */
export const BottomSheet: React.FC<Props> = ({
  visible,
  onClose,
  withYearSelect,
  title,
  maxHeight = '70%',
  children,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const progress = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const [sheetHeight, setSheetHeight] = useState(0);
  const sheetHeightRef = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const sheetId = useRef(0);
  if (!sheetId.current) {
    sheetId.current = nextSheetId++;
  }

  // Đang mở → lên đầu ngăn xếp; bắt đầu đóng / gỡ → nhường bảng bên dưới
  useEffect(() => {
    const id = sheetId.current;
    if (visible) {
      openSheets.push(id);
    }
    return () => removeSheet(id);
  }, [visible]);

  useEffect(() => {
    if (visible) {
      dragY.setValue(0);
      setMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible, progress, dragY]);

  const panResponder = useMemo(() => {
    const springBack = () =>
      Animated.spring(dragY, {
        toValue: 0,
        bounciness: 0,
        speed: 20,
        useNativeDriver: false,
      }).start();
    // Chỉ nhận khi kéo dọc rõ ràng: chạm (tap) vẫn tới nút đóng trong tiêu đề
    const isVerticalDrag = (dx: number, dy: number) =>
      isTopSheet(sheetId.current) &&
      Math.abs(dy) > 4 &&
      Math.abs(dy) > Math.abs(dx);
    return PanResponder.create({
      // Nhận ngay khi chạm vùng trống của thanh kéo / tiêu đề (nút X là con
      // nên vẫn được ưu tiên nhận chạm của nó)
      onStartShouldSetPanResponder: () => isTopSheet(sheetId.current),
      onMoveShouldSetPanResponder: (_, g) => isVerticalDrag(g.dx, g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) => isVerticalDrag(g.dx, g.dy),
      onPanResponderGrant: () => dragY.stopAnimation(),
      onPanResponderMove: (_, g) => dragY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        const limit = sheetHeightRef.current * CLOSE_RATIO;
        if (g.dy > 0 && (g.dy > limit || g.vy > CLOSE_VELOCITY)) {
          // Giữ nguyên dragY: hiệu ứng đóng trượt tiếp từ vị trí đang kéo
          onCloseRef.current();
        } else {
          springBack();
        }
      },
      onPanResponderTerminate: springBack,
      onPanResponderTerminationRequest: () => false,
    });
  }, [dragY]);

  const onSheetLayout = (e: LayoutChangeEvent) => {
    sheetHeightRef.current = e.nativeEvent.layout.height;
    setSheetHeight(e.nativeEvent.layout.height);
  };

  // Lớp ngoài: trượt mở / đóng (native driver). Lớp trong: quãng kéo tay
  // (JS driver — setValue liên tục theo ngón tay). Tách 2 lớp để không trộn
  // node native với node JS trong cùng một phép tính.
  const openY = useMemo(
    () =>
      progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }),
    [progress, height],
  );
  // Nền mờ nhạt dần theo quãng kéo (lồng trong lớp mờ theo progress)
  const dragFade = useMemo(
    () =>
      dragY.interpolate({
        inputRange: [0, Math.max(sheetHeight, 1)],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [dragY, sheetHeight],
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Animated.View style={[styles.fill, { opacity: dragFade }]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
            />
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={{ maxHeight, transform: [{ translateY: openY }] }}
        >
          <Animated.View
            onLayout={onSheetLayout}
            style={[
              styles.sheet,
              {
                paddingBottom: insets.bottom + spacing.sm,
                transform: [{ translateY: dragY }],
              },
            ]}
          >
            <View
              {...panResponder.panHandlers}
              style={title ? styles.dragArea : styles.dragAreaNoTitle}
            >
              <View style={styles.handle} />
              {title ? (
                <View style={styles.header}>
                  <Text style={styles.title} numberOfLines={1}>
                    {title}
                  </Text>
                  {withYearSelect && <YearSelect />}
                  <Pressable
                    onPress={onClose}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                  >
                    <X size={22} color={colors.textSecondary} />
                  </Pressable>
                </View>
              ) : null}
            </View>
            {children}
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  fill: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  // Vùng kéo: thanh kéo + tiêu đề; đệm thêm để dễ chạm khi không có tiêu đề
  dragArea: { paddingTop: spacing.sm },
  dragAreaNoTitle: { paddingTop: spacing.sm, paddingBottom: spacing.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.text },
});
