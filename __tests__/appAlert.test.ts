import { Alert } from 'react-native';
import {
  alertStore,
  appAlert,
  errorText,
  inferAlertType,
} from '../src/components/common/appAlert';

describe('appAlert', () => {
  let unregister: (() => void) | undefined;

  beforeEach(() => {
    alertStore.reset();
    unregister = alertStore.registerHost();
  });
  afterEach(() => {
    unregister?.();
    unregister = undefined;
    jest.restoreAllMocks();
  });

  test('suy ra trạng thái từ các nút', () => {
    expect(inferAlertType([])).toBe('info');
    expect(inferAlertType([{ text: 'OK' }])).toBe('info');
    expect(
      inferAlertType([{ text: 'Hủy', style: 'cancel' }, { text: 'Gửi' }]),
    ).toBe('confirm');
    expect(
      inferAlertType([
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive' },
      ]),
    ).toBe('danger');
  });

  test('xếp hàng và hiện lần lượt', () => {
    const listener = jest.fn();
    const unsub = alertStore.subscribe(listener);
    appAlert.error('A', 'lỗi');
    appAlert.alert('B');
    expect(listener).toHaveBeenCalledTimes(2);

    const first = alertStore.getCurrent()!;
    expect(first).toMatchObject({ title: 'A', message: 'lỗi', type: 'error' });
    expect(alertStore.hasNext()).toBe(true);

    alertStore.dismiss(first.id);
    expect(alertStore.getCurrent()).toMatchObject({ title: 'B', type: 'info' });
    expect(alertStore.hasNext()).toBe(false);

    // Gỡ id không còn trong hàng đợi → không báo lại
    alertStore.dismiss(first.id);
    expect(listener).toHaveBeenCalledTimes(3);
    unsub();
  });

  test('type truyền vào được ưu tiên, cancelable mặc định true', () => {
    appAlert.alert('X', undefined, [{ text: 'Xóa', style: 'destructive' }], {
      type: 'warning',
    });
    expect(alertStore.getCurrent()).toMatchObject({
      type: 'warning',
      cancelable: true,
    });
  });

  test('confirm trả true / false theo nút được chọn', async () => {
    const yes = appAlert.confirm({
      title: 'Đăng xuất?',
      confirmText: 'Đồng ý',
      cancelText: 'Hủy',
      destructive: true,
    });
    const req = alertStore.getCurrent()!;
    expect(req.type).toBe('danger');
    req.buttons[1].onPress?.();
    await expect(yes).resolves.toBe(true);

    alertStore.dismiss(req.id);
    const no = appAlert.confirm({
      title: 'Gửi?',
      confirmText: 'Gửi',
      cancelText: 'Hủy',
    });
    const req2 = alertStore.getCurrent()!;
    expect(req2.type).toBe('confirm');
    req2.onDismiss?.(); // chạm nền mờ
    await expect(no).resolves.toBe(false);
  });

  test('chưa gắn host → dùng Alert gốc', () => {
    unregister?.();
    unregister = undefined;
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onPress = jest.fn();
    appAlert.alert('T', 'M', [{ text: '', onPress }]);
    expect(alertStore.getCurrent()).toBeUndefined();
    expect(spy).toHaveBeenCalledTimes(1);
    const buttons = spy.mock.calls[0][2]!;
    expect(buttons[0].text).toBe('OK');
    buttons[0].onPress?.();
    expect(onPress).toHaveBeenCalled();
  });

  test('errorText', () => {
    expect(errorText(new Error('Hết hạn'), 'x')).toBe('Hết hạn');
    expect(errorText(new Error(''), 'x')).toBe('x');
    expect(errorText('chuỗi', 'x')).toBe('x');
  });
});
