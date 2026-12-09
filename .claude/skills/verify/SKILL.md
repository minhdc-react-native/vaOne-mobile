---
name: verify
description: Chạy toàn bộ kiểm tra của vaOne-mobile (TypeScript, ESLint, Jest, Metro bundle iOS) và báo kết quả gọn. Dùng sau mọi thay đổi code trước khi báo "xong", khi người dùng gõ /verify, hoặc hỏi "kiểm tra lại dự án / chạy test / build có lỗi không".
---

# Kiểm tra dự án vaOne-mobile

## Chạy

```bash
cd /Volumes/VACOM/Projects/RN/vaOne-mobile && yarn -s verify
```

Script `scripts/verify.sh` tự nạp nvm (Node theo `.nvmrc`) và chạy lần lượt:

1. `tsc --noEmit`
2. `eslint src scripts`
3. `jest` (bỏ qua `__tests__/App.test.tsx` — test mẫu của template, lỗi đã biết do Jest chưa biên dịch ESM của react-navigation)
4. `react-native bundle` iOS release vào thư mục tạm rồi xóa

Đặt `timeout` cho lệnh khoảng 400000 ms (bundle mất 1–2 phút).

## Khi có lỗi

- Sửa lỗi rồi chạy lại cho tới khi `✅ Tất cả kiểm tra đều qua`.
- Lỗi ESLint thường gặp: import thừa sau khi refactor; import `lucide-react-native` trực tiếp (phải qua `@/theme/icons`).
- Trước khi sửa lint hàng loạt có thể chạy `npx prettier --write src __tests__`.
- Test mới import file kéo theo icon / react-native (VD: `constants/documentTypes.ts`) sẽ lỗi ESM trong Jest → `jest.mock` đúng hàm cần dùng (VD `jest.mock('../src/constants/documentTypes', () => ({ hasDocumentDetail: ... }))`).

## Không làm

- Không chạy `xcodebuild`, `gradlew`, `yarn ios/android`, `pod install` để "kiểm tra" — tốn nhiều GB ổ trong (máy người dùng thường gần đầy). Báo người dùng tự build native nếu cần.

## Báo cáo

Liệt kê từng bước ✔/✖ bằng tiếng Việt. Nói rõ phần nào **chưa** kiểm chứng (chạy trên máy thật, gọi API server thật).
