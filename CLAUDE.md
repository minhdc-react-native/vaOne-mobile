# vaOne Mobile — hướng dẫn cho Claude

App React Native quản trị dữ liệu kế toán của VACOM. Giao tiếp với người dùng bằng **tiếng Việt**.

## Nền tảng
- React Native **0.88** CLI thuần (New Architecture, Hermes). **Không dùng Expo.**
- Node **22.23.2** (`.nvmrc`), quản lý gói **yarn 1.22**. Không dùng npm, không tạo `package-lock.json`.
- Trong shell không tương tác, nạp nvm trước khi chạy lệnh:
  `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use`
- Sau khi thêm hoặc gỡ native module: `cd ios && bundle exec pod install`.
- Podfile `post_install` ép mọi Pods dùng iOS ≥ `min_ios_version_supported` (Xcode 26+ không nhận 13.0). Giữ nguyên đoạn này.
- **Version:** nguồn duy nhất là `version.json` (`version` x.y.z + `buildNumber`). Đổi bằng `yarn version:build` / `version:bump patch|minor|major` / `version:set x.y.z`; sửa tay thì chạy `yarn version:sync`. Android đọc thẳng file khi build; iOS được script `scripts/version.js` ghi vào `project.pbxproj` (tự chạy trước `yarn ios`; build/archive bằng Xcode thì phải sync trước). JS dùng `src/config/appVersion.ts`. Không sửa trực tiếp MARKETING_VERSION / versionCode.
- App ID: `com.vacom.vaone.vn` (iOS + Android `applicationId`); `namespace` / package Kotlin vẫn `com.vaonemobile`.
- Backend: ABP / OpenIddict "VaOneApi" (`src/config/env.ts`). Nghiệp vụ, API và kiểu dữ liệu **sao từ web** `/Volumes/VACOM/Projects/Web/vaOnline2026/src` (`api/`, `features/`). Ghi nguồn web ở đầu file mobile tương ứng.

## Kiểm tra trước khi báo xong
```bash
npx tsc --noEmit && npx eslint src && npx jest
yarn -s react-native bundle --platform ios --dev false --entry-file index.js --bundle-output <scratch>/x.bundle
```

## Quy ước code
- Import qua alias `@/` (→ `src/`).
- **Icon:** chỉ import từ `@/theme/icons`; thêm icon mới theo dạng `lucide-react-native/icons/<tên>`. ESLint chặn import cả gói (Metro không tree-shake, cả gói ~1,8 MB).
- **Định dạng số:** luôn dùng hook `useNumberFormat()` (`src/hooks/`): `money(value, currencyCode?)` cho tiền (tự chọn số lẻ hạch toán / ngoại tệ), `fmt(value, type)` cho `exchange` / `price` / `foreignPrice` / `quantity` / `ratio`. Theo tham số tenant (`GET /api/app/tenant-setting`, đồng bộ bởi `useParamSystemSync`, lưu ở `paramSystemStore`; mặc định `DEFAULT_PARAM_SYSTEM` trong `utils/numberFormat.ts`, giống web). Số 0 hiện theo `displayZero` (mặc định rỗng) — ô tổng / số dư nổi bật truyền `{ keepZero: true }`. Không tự dùng `Intl.NumberFormat` / `toLocaleString` cho số.
- **Ưu tiên tối thiểu thư viện:** dùng `fetch` (`services/api/client.ts`), `Intl` (`utils/format.ts`), `rules` của react-hook-form, `Animated` của RN. Mọi thư viện mới phải có lý do về hiệu năng hoặc dung lượng. Không thêm axios, zod, moment/dayjs, react-native-localize.
- State: zustand + persist, luôn dùng selector (`useAuthStore(s => s.x)`), không destructure cả store.
- Dữ liệu server: react-query; query key bắt đầu bằng `[domain, orgUnitId, ...]`, chỉ chạy khi `enabled: !!orgId`.
- Danh sách dài: `FlatList`/`SectionList` (hoặc FlashList), không dùng `ScrollView` + `map`.
- Chuỗi hiển thị: luôn đặt trong `src/i18n/locales/vi.json` và `en.json` (thêm đủ cả hai).
- Phân quyền: key ABP `VaOneApi.*` trong `src/permissions/rules.ts`, kiểm tra bằng `usePermissions().can`.

## Giao diện
- Màu thương hiệu `#E11C2A`, chỉ lấy từ `src/theme/colors.ts`. Chữ trên nền nhạt của màu chủ đạo dùng `primaryDark` (đủ tương phản AA). Lỗi dùng `danger` (đỏ đậm, khác màu thương hiệu).
- Thanh trạng thái: đặt `statusBarStyle` trong options của native-stack (`'light'` cho màn có header đỏ, `'dark'` cho nền sáng). Không dùng component `<StatusBar>` vì iOS đang để `UIViewControllerBasedStatusBarAppearance = true`.
- Modal chọn/lọc: dùng `BottomSheet` (`components/common`): nền mờ phủ toàn màn hình hiện dần, chỉ bảng trượt lên. Không dùng `<Modal animationType="slide">` vì nó trượt cả lớp nền mờ.
- Công tắc bật/tắt: dùng `AppSwitch` (40×24, giống nhau iOS/Android), không dùng `Switch` native (iOS cố định 51×31).
- Lọc thời gian (chứng từ, báo cáo): dùng `TimeRangeSelect` + `utils/timeRange.ts` (mã kỳ giống web: `this_month`, `jan`…`dec`, `q1`…`q4`…). Danh sách chứng từ dùng `allowAll`; báo cáo thì không, và gửi mã kỳ lên server qua tham số `time`.
- RN 0.88 đã bỏ `StyleSheet.absoluteFillObject`: dùng `StyleSheet.absoluteFill` (style prop) hoặc tự viết `position: 'absolute', top/right/bottom/left: 0`.
- Logo: `AppLogo` / `src/assets/images.ts` (logo chữ đỏ, chỉ đặt trên nền sáng).

## Cấu trúc phân hệ
- 11 phân hệ khai báo trong `src/constants/menu.ts`; mỗi phân hệ nằm trong `src/screens/modules/<tên>/`.
- Phân hệ có nhiều màn hình thì dùng stack riêng (mẫu: `cashBank/CashBankStack.tsx`, cấu hình trong `cashBankConfig.ts`). UI **riêng** phân hệ ở `modules/<tên>/components/`; khối UI dùng chung (`Card`, `Chip`, `SectionHeader`, `LinkRow`) ở `src/components/common/blocks.tsx`.
- **Danh mục và báo cáo là dùng chung, không đặt trong phân hệ:**
  - Danh mục: `src/screens/categories/<tên>/`, route trong `CategoryStackParamList`, đăng ký ở `screens/categories/index.ts` (`CATEGORY_SCREENS` đã gắn quyền qua `withPermission`, `CATEGORY_ROUTES` mã web → route). Mẫu: Hệ thống tài khoản.
  - Báo cáo: `src/screens/reports/<tên>/`, route trong `ReportStackParamList`, đăng ký ở `screens/reports/index.ts` (`REPORT_SCREENS`, `REPORT_ROUTES` mã báo cáo web → route). Chuỗi i18n ở `reports.titles.<mã web>` và `reports.<tên>.*`. Mẫu: Sổ quỹ tiền mặt.
  - Stack phân hệ nào cần: gộp `CategoryStackParamList & ReportStackParamList` vào ParamList, render `[...CATEGORY_SCREENS, ...REPORT_SCREENS].map(s => <Stack.Screen key name component options={({route}) => s.options(t, route.params)} />)`, mở bằng `CATEGORY_ROUTES[id]` / `REPORT_ROUTES[id]` (không có = "đang xây dựng").
  - Không import gì từ `screens/modules/*` trong danh mục/báo cáo. Mở chứng từ từ báo cáo: kiểm tra `routeNames.includes('VoucherDetail')` và `hasVoucherDetail(code)` (`src/constants/vouchers.ts`).
  - Logic xử lý dữ liệu tách ra file `*Utils.ts` thuần và có unit test trong `__tests__/`.
- Form sửa: react-hook-form `rules` với message là key i18n; hỏi lại khi rời màn chưa lưu bằng `usePreventRemove(isDirty && !saved, …)` + `headerBackButtonMenuEnabled: false` trên screen. **Không** dùng listener `beforeRemove` + `preventDefault` (native-stack đóng màn native trước, gây lỗi "removed natively but didn't get removed JS state"). Sau khi lưu: `setSaved(true)` rồi `goBack()` trong effect. Nút Lưu cố định ở đáy. Android `Alert` tối đa 3 nút.
