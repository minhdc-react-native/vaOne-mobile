# vaOne Mobile — hướng dẫn cho Claude

App React Native quản trị dữ liệu kế toán của VACOM. Giao tiếp với người dùng bằng **tiếng Việt**.

## Nền tảng
- React Native **0.88** CLI thuần (New Architecture, Hermes). **Không dùng Expo.**
- Node **22.23.2** (`.nvmrc`), quản lý gói **yarn 1.22**. Không dùng npm, không tạo `package-lock.json`.
- Trong shell không tương tác, nạp nvm trước khi chạy lệnh:
  `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use`
- Sau khi thêm hoặc gỡ native module: `cd ios && bundle exec pod install`.
- Podfile `post_install` ép mọi Pods dùng iOS ≥ `min_ios_version_supported` (Xcode 26+ không nhận 13.0). Giữ nguyên đoạn này.
- Backend: ABP / OpenIddict "VaOneApi" (`src/config/env.ts`). Nghiệp vụ, API và kiểu dữ liệu **sao từ web** `/Volumes/VACOM/Projects/Web/vaOnline2026/src` (`api/`, `features/`). Ghi nguồn web ở đầu file mobile tương ứng.

## Kiểm tra trước khi báo xong
```bash
npx tsc --noEmit && npx eslint src && npx jest
yarn -s react-native bundle --platform ios --dev false --entry-file index.js --bundle-output <scratch>/x.bundle
```

## Quy ước code
- Import qua alias `@/` (→ `src/`).
- **Icon:** chỉ import từ `@/theme/icons`; thêm icon mới theo dạng `lucide-react-native/icons/<tên>`. ESLint chặn import cả gói (Metro không tree-shake, cả gói ~1,8 MB).
- **Ưu tiên tối thiểu thư viện:** dùng `fetch` (`services/api/client.ts`), `Intl` (`utils/format.ts`), `rules` của react-hook-form, `Animated` của RN. Mọi thư viện mới phải có lý do về hiệu năng hoặc dung lượng. Không thêm axios, zod, moment/dayjs, react-native-localize.
- State: zustand + persist, luôn dùng selector (`useAuthStore(s => s.x)`), không destructure cả store.
- Dữ liệu server: react-query; query key bắt đầu bằng `[domain, orgUnitId, ...]`, chỉ chạy khi `enabled: !!orgId`.
- Danh sách dài: `FlatList`/`SectionList` (hoặc FlashList), không dùng `ScrollView` + `map`.
- Chuỗi hiển thị: luôn đặt trong `src/i18n/locales/vi.json` và `en.json` (thêm đủ cả hai).
- Phân quyền: key ABP `VaOneApi.*` trong `src/permissions/rules.ts`, kiểm tra bằng `usePermissions().can`.

## Giao diện
- Màu thương hiệu `#E11C2A`, chỉ lấy từ `src/theme/colors.ts`. Chữ trên nền nhạt của màu chủ đạo dùng `primaryDark` (đủ tương phản AA). Lỗi dùng `danger` (đỏ đậm, khác màu thương hiệu).
- Thanh trạng thái: đặt `statusBarStyle` trong options của native-stack (`'light'` cho màn có header đỏ, `'dark'` cho nền sáng). Không dùng component `<StatusBar>` vì iOS đang để `UIViewControllerBasedStatusBarAppearance = true`.
- Logo: `AppLogo` / `src/assets/images.ts` (logo chữ đỏ, chỉ đặt trên nền sáng).

## Cấu trúc phân hệ
- 11 phân hệ khai báo trong `src/constants/menu.ts`; mỗi phân hệ nằm trong `src/screens/modules/<tên>/`.
- Phân hệ có nhiều màn hình thì dùng stack riêng (mẫu: `cashBank/CashBankStack.tsx`, cấu hình trong `cashBankConfig.ts`, UI dùng chung trong `components/ui.tsx`).
- Báo cáo của phân hệ: `modules/<tên>/reports/` (mẫu: Sổ quỹ tiền mặt). Logic xử lý dữ liệu tách ra file `*Utils.ts` thuần và có unit test trong `__tests__/`.
