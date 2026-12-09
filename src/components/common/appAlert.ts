import { Alert } from 'react-native';

/**
 * Hộp thoại thông báo / xác nhận của app, thay `Alert.alert` của RN.
 *
 * Gọi được ở mọi nơi (kể cả ngoài component): `appAlert.alert(...)` cùng chữ ký
 * với `Alert.alert`, thêm tham số `type`. Hiển thị bởi `AppAlertHost` gắn 1 lần
 * ở gốc app; store này không phụ thuộc React để host chỉ render lại chính nó.
 *
 * Nhiều alert gọi liên tiếp được xếp hàng, hiện lần lượt.
 */

export type AlertType =
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'confirm'
  | 'danger';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  /**
   * Chạy sau khi hộp thoại đã đóng hẳn (như Alert gốc) — an toàn để
   * `navigation.goBack()` / `dispatch` hay mở alert khác.
   */
  onPress?: () => void;
  /**
   * Việc cần chờ (VD gọi API xóa): nút hiện vòng xoay, các nút khác bị khóa,
   * hộp thoại giữ nguyên đến khi Promise xong rồi mới đóng. Thành công → chạy
   * tiếp `onPress` (VD goBack sau khi xóa); bị từ chối → chỉ đóng. Alert mở
   * trong lúc chờ (VD báo lỗi) sẽ hiện nối tiếp ngay sau đó.
   */
  onPressAsync?: () => Promise<unknown>;
}

export interface AlertOptions {
  /** Mặc định: có nút destructive → danger; nhiều nút → confirm; còn lại info */
  type?: AlertType;
  /**
   * Chạm nền mờ / nút Back Android để đóng (mặc định true). Khi đóng kiểu này
   * sẽ chạy nút `cancel` nếu có, nếu không thì chỉ gọi `onDismiss`.
   */
  cancelable?: boolean;
  onDismiss?: () => void;
}

export interface AlertRequest {
  id: number;
  type: AlertType;
  title: string;
  message?: string;
  /** Rỗng → host hiện 1 nút "Đồng ý" */
  buttons: AlertButton[];
  cancelable: boolean;
  onDismiss?: () => void;
}

type Listener = () => void;

let queue: AlertRequest[] = [];
let nextId = 1;
let hostCount = 0;
const listeners = new Set<Listener>();

const emit = () => listeners.forEach(l => l());

export const inferAlertType = (buttons: AlertButton[]): AlertType => {
  if (buttons.some(b => b.style === 'destructive')) {
    return 'danger';
  }
  return buttons.length > 1 ? 'confirm' : 'info';
};

const show = (
  title: string,
  message?: string,
  buttons: AlertButton[] = [],
  options: AlertOptions = {},
): void => {
  // Chưa gắn host (VD test đơn vị): dùng Alert gốc để không mất thông báo
  if (hostCount === 0) {
    const native = buttons.map(b => ({
      text: b.text || 'OK',
      style: b.style,
      onPress: () => {
        const done = () => b.onPress?.();
        b.onPressAsync ? b.onPressAsync().then(done, () => {}) : done();
      },
    }));
    Alert.alert(title, message, native, {
      cancelable: options.cancelable,
      onDismiss: options.onDismiss,
    });
    return;
  }
  queue = [
    ...queue,
    {
      id: nextId++,
      type: options.type ?? inferAlertType(buttons),
      title,
      message,
      buttons,
      cancelable: options.cancelable ?? true,
      onDismiss: options.onDismiss,
    },
  ];
  emit();
};

/** 1 nút; `text` rỗng → host hiện "Đồng ý" theo ngôn ngữ đang dùng */
const simple =
  (type: AlertType) =>
  (title: string, message?: string, onClose?: () => void) =>
    show(title, message, onClose ? [{ text: '', onPress: onClose }] : [], {
      type,
      onDismiss: onClose,
    });

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText: string;
  cancelText: string;
  /** Hành động phá hủy (xóa, đăng xuất, bỏ thay đổi) → nút đỏ, icon cảnh báo */
  destructive?: boolean;
}

export const appAlert = {
  /** Cùng chữ ký `Alert.alert`, thêm `options.type` */
  alert: show,
  info: simple('info'),
  success: simple('success'),
  warning: simple('warning'),
  error: simple('error'),
  /** Hỏi xác nhận, trả về true khi người dùng chọn nút xác nhận */
  confirm: ({
    title,
    message,
    confirmText,
    cancelText,
    destructive,
  }: ConfirmOptions): Promise<boolean> =>
    new Promise(resolve =>
      show(
        title,
        message,
        [
          { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
          {
            text: confirmText,
            style: destructive ? 'destructive' : 'default',
            onPress: () => resolve(true),
          },
        ],
        { onDismiss: () => resolve(false) },
      ),
    ),
};

// ---- Dành cho AppAlertHost ----

export const alertStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Alert đang hiện (đầu hàng đợi) */
  getCurrent: (): AlertRequest | undefined => queue[0],
  /** Còn alert chờ sau alert đang hiện */
  hasNext: () => queue.length > 1,
  dismiss(id: number) {
    const before = queue.length;
    queue = queue.filter(a => a.id !== id);
    if (queue.length !== before) {
      emit();
    }
  },
  registerHost() {
    hostCount++;
    return () => {
      hostCount--;
    };
  },
  /** Chỉ dùng trong test */
  reset() {
    queue = [];
    emit();
  },
};

/** Thông báo lỗi để hiện cho người dùng (message của Error, hoặc chuỗi dự phòng) */
export const errorText = (e: unknown, fallback: string): string =>
  e instanceof Error && e.message ? e.message : fallback;
