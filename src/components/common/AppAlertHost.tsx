import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  CircleCheck,
  CircleHelp,
  CircleX,
  Info,
  TriangleAlert,
  type IconType,
} from '@/theme/icons';
import { colors, spacing } from '@/theme';
import {
  alertStore,
  type AlertButton,
  type AlertRequest,
  type AlertType,
} from './appAlert';

const TYPE_STYLE: Record<
  AlertType,
  { icon: IconType; color: string; tint: string }
> = {
  info: { icon: Info, color: colors.info, tint: colors.infoLight },
  success: { icon: CircleCheck, color: colors.success, tint: colors.successLight },
  warning: { icon: TriangleAlert, color: colors.warning, tint: colors.warningLight },
  error: { icon: CircleX, color: colors.danger, tint: colors.dangerLight },
  confirm: { icon: CircleHelp, color: colors.info, tint: colors.infoLight },
  danger: { icon: TriangleAlert, color: colors.danger, tint: colors.dangerLight },
};

const FADE_IN_MS = 180;
const FADE_OUT_MS = 160;
const CARD_OUT_MS = 130;
/** iOS: chờ Modal báo đã gỡ (onDismiss); quá hạn thì vẫn chạy tiếp */
const DISMISS_FALLBACK_MS = 450;
const MAX_FONT_SCALE = 1.4;

type Variant = 'primary' | 'danger' | 'neutral' | 'ghost';

interface ButtonItem {
  button: AlertButton;
  variant: Variant;
}

/**
 * Xếp nút giống hộp thoại hệ thống: ≤ 2 nút xếp ngang, nút Hủy bên trái;
 * ≥ 3 nút xếp dọc, nút Hủy cuối. Nút "chính" (default cuối cùng) tô màu
 * thương hiệu, destructive tô đỏ đậm, các nút default còn lại dạng nhạt.
 */
const arrangeButtons = (
  buttons: AlertButton[],
  okText: string,
): { items: ButtonItem[]; horizontal: boolean } => {
  const list: AlertButton[] = buttons.length
    ? buttons.map(b => (b.text ? b : { ...b, text: okText }))
    : [{ text: okText }];
  const cancels = list.filter(b => b.style === 'cancel');
  const others = list.filter(b => b.style !== 'cancel');
  const lastDefault = others.filter(b => b.style !== 'destructive').pop();
  const toItem = (b: AlertButton): ButtonItem => ({
    button: b,
    variant:
      b.style === 'cancel'
        ? 'neutral'
        : b.style === 'destructive'
        ? 'danger'
        : b === lastDefault
        ? 'primary'
        : 'ghost',
  });
  const horizontal = list.length <= 2;
  const ordered = horizontal ? [...cancels, ...others] : [...others, ...cancels];
  return { items: ordered.map(toItem), horizontal };
};

/**
 * Hiển thị hộp thoại của `appAlert` (thay `Alert.alert`). Gắn 1 lần ở gốc app,
 * trong `SafeAreaProvider`.
 *
 * Hiệu năng: chỉ host render lại khi có alert (đọc store qua
 * `useSyncExternalStore`), Modal chỉ gắn khi đang hiện, mọi hiệu ứng chạy
 * native driver. Alert xếp hàng được nối tiếp trong cùng Modal (không gỡ rồi
 * dựng lại → tránh lỗi iOS "present while dismissing").
 */
export const AppAlertHost: React.FC = () => {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const current = useSyncExternalStore(
    alertStore.subscribe,
    alertStore.getCurrent,
  );
  const [shown, setShown] = useState<AlertRequest>();
  const [visible, setVisible] = useState(false);
  const [loadingIndex, setLoadingIndex] = useState(-1);
  const backdrop = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;
  /** Đang đóng / đang chờ onPressAsync → bỏ qua chạm khác */
  const busy = useRef(false);
  /** onPress chờ chạy sau khi hộp thoại đóng hẳn */
  const pending = useRef<(() => void) | undefined>(undefined);

  useEffect(() => alertStore.registerHost(), []);

  const flushPending = useCallback(() => {
    const fn = pending.current;
    pending.current = undefined;
    fn?.();
  }, []);

  // Hiện alert đầu hàng đợi / ẩn Modal khi hết
  useEffect(() => {
    if (current) {
      if (current === shown) {
        return;
      }
      // Modal vẫn giữ (nối tiếp alert) → chạy luôn onPress của alert trước
      flushPending();
      busy.current = false;
      setShown(current);
      setLoadingIndex(-1);
      setVisible(true);
      card.setValue(0);
      Animated.parallel([
        Animated.timing(backdrop, {
          toValue: 1,
          duration: FADE_IN_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(card, {
          toValue: 1,
          damping: 18,
          stiffness: 260,
          mass: 0.7,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (visible) {
      // Giữ `shown` để Modal còn gắn → iOS gọi được onDismiss
      setVisible(false);
    }
  }, [current, shown, visible, backdrop, card, flushPending]);

  // Android gỡ Modal đồng bộ; iOS chờ onDismiss (kèm hạn dự phòng)
  useEffect(() => {
    if (visible || !pending.current) {
      return;
    }
    if (Platform.OS !== 'ios') {
      flushPending();
      return;
    }
    const timer = setTimeout(flushPending, DISMISS_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [visible, flushPending]);

  const close = useCallback(
    (request: AlertRequest, after?: () => void) => {
      busy.current = true;
      pending.current = after;
      const cardOut = Animated.timing(card, {
        toValue: 0,
        duration: CARD_OUT_MS,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      });
      // Còn alert phía sau thì giữ nền mờ, chỉ đổi thẻ
      const anim = alertStore.hasNext()
        ? cardOut
        : Animated.parallel([
            cardOut,
            Animated.timing(backdrop, {
              toValue: 0,
              duration: FADE_OUT_MS,
              easing: Easing.in(Easing.quad),
              useNativeDriver: true,
            }),
          ]);
      anim.start(() => alertStore.dismiss(request.id));
    },
    [backdrop, card],
  );

  const onPressButton = useCallback(
    (button: AlertButton, index: number) => {
      if (!shown || busy.current) {
        return;
      }
      if (!button.onPressAsync) {
        close(shown, button.onPress);
        return;
      }
      busy.current = true;
      setLoadingIndex(index);
      const request = shown;
      button.onPressAsync().then(
        () => close(request, button.onPress),
        () => close(request),
      );
    },
    [close, shown],
  );

  /** Chạm nền mờ / nút Back Android */
  const onRequestDismiss = useCallback(() => {
    if (!shown || busy.current || !shown.cancelable) {
      return;
    }
    const cancel = shown.buttons.find(b => b.style === 'cancel');
    close(shown, cancel?.onPress ?? shown.onDismiss);
  }, [close, shown]);

  const okText = t('common.ok');
  const layout = useMemo(
    () => (shown ? arrangeButtons(shown.buttons, okText) : undefined),
    [shown, okText],
  );

  const cardAnim = useMemo(
    () => ({
      opacity: card.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      }),
      transform: [
        {
          scale: card.interpolate({
            inputRange: [0, 1],
            outputRange: [0.9, 1],
          }),
        },
      ],
    }),
    [card],
  );
  const iconAnim = useMemo(
    () => ({
      transform: [
        {
          scale: card.interpolate({
            inputRange: [0, 1],
            outputRange: [0.5, 1],
          }),
        },
      ],
    }),
    [card],
  );

  if (!shown || !layout) {
    return null;
  }

  const { icon: Icon, color, tint } = TYPE_STYLE[shown.type];
  const loading = loadingIndex >= 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onRequestDismiss}
      onDismiss={flushPending}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: backdrop }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onRequestDismiss}
            accessible={false}
          />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.card, { width: Math.min(width - 48, 340) }, cardAnim]}
        >
          <Animated.View
            style={[styles.iconWrap, { backgroundColor: tint }, iconAnim]}
          >
            <Icon size={30} color={color} strokeWidth={2.2} />
          </Animated.View>

          <Text style={styles.title} maxFontSizeMultiplier={MAX_FONT_SCALE}>
            {shown.title}
          </Text>
          {shown.message ? (
            <ScrollView
              style={[styles.messageScroll, { maxHeight: height * 0.4 }]}
              bounces={false}
              showsVerticalScrollIndicator={false}
            >
              <Text
                style={styles.message}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
              >
                {shown.message}
              </Text>
            </ScrollView>
          ) : null}

          <View
            style={layout.horizontal ? styles.buttonsRow : styles.buttonsCol}
          >
            {layout.items.map(({ button, variant }, index) => (
              <AlertActionButton
                key={index}
                text={button.text}
                variant={variant}
                loading={loadingIndex === index}
                disabled={loading && loadingIndex !== index}
                grow={layout.horizontal}
                onPress={() => onPressButton(button, index)}
              />
            ))}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

interface ActionProps {
  text: string;
  variant: Variant;
  loading: boolean;
  disabled: boolean;
  grow: boolean;
  onPress: () => void;
}

const AlertActionButton: React.FC<ActionProps> = ({
  text,
  variant,
  loading,
  disabled,
  grow,
  onPress,
}) => {
  const filled = variant === 'primary' || variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        grow && styles.buttonGrow,
        BUTTON_BG[variant],
        disabled && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={filled ? colors.textOnPrimary : colors.primary}
        />
      ) : (
        <Text
          style={[styles.buttonText, BUTTON_TEXT[variant]]}
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
        >
          {text}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17,17,20,0.5)',
  },
  card: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl - 4,
    paddingBottom: spacing.lg + 4,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  messageScroll: { flexGrow: 0, alignSelf: 'stretch', marginTop: spacing.sm },
  message: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: 10,
    marginTop: spacing.xl,
  },
  buttonsCol: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  button: {
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonGrow: { flex: 1 },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.8 },
  buttonText: { fontSize: 15, fontWeight: '600' },
});

const BUTTON_BG = StyleSheet.create({
  primary: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  neutral: { backgroundColor: colors.background },
  ghost: { backgroundColor: colors.primaryLight },
});

const BUTTON_TEXT = StyleSheet.create({
  primary: { color: colors.textOnPrimary },
  danger: { color: colors.textOnPrimary },
  neutral: { color: colors.text },
  ghost: { color: colors.primaryDark },
});
