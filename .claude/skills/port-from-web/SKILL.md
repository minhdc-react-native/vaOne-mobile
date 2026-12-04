---
name: port-from-web
description: Chuyển một tính năng từ web vaOnline2026 sang app mobile vaOne-mobile (API, kiểu dữ liệu, cấu hình, nhãn i18n, phân quyền, cách tính). Dùng khi người dùng nhắc "giống web", "theo web", "như trên web đã thiết kế", hoặc yêu cầu làm màn hình / nghiệp vụ / danh mục / báo cáo mà web đã có.
---

# Chuyển tính năng từ web vaOnline2026 sang mobile

Web: `/Volumes/VACOM/Projects/Web/vaOnline2026/src` (React + Vite, backend ABP "VaOneApi").
KHÔNG đọc/copy file bí mật trong thư mục web (.p8, client_secret*.json, .env).

## 1. Tìm nguồn bên web (đọc trước khi viết)
| Cần gì | Tìm ở web |
|---|---|
| API | `api/services/<x>.service.ts` (URL, method, body) |
| Kiểu dữ liệu | `api/types/**/<x>.types.ts` |
| Cấu hình phân hệ / luồng | `features/<module>/<module>-config.ts` (nodes, children, categories, reports) |
| Cột, bộ lọc, cách tính | `features/**/<x>Config*.tsx`, `features/**/*-utils.ts`, `shared/utils/helper.ts` |
| Quyền | `core/permissions/permissionRules.ts` (alias → key `VaOneApi.*`) |
| Nhãn | `i18n/locales/{vi,en}/{common,table}.json` |

Lấy nhãn vi/en nhanh bằng `node -e "require('./i18n/locales/vi/table.json')..."` thay vì tự dịch.

## 2. Ánh xạ sang quy ước mobile (xem CLAUDE.md)
| Web | Mobile |
|---|---|
| `axiosClient.get/post/put/delete` | `api.get/post/put/delete` (`src/services/api/client.ts`) |
| zod schema | `rules` của react-hook-form, message là key i18n |
| dayjs | `src/utils/format.ts` (ngày), `utils/timeRange.ts` (kỳ) |
| `getFormatNumber` / `useDecimal` | `useNumberFormat()` → `money()` / `fmt(value, type)` |
| `useApiQuery` + queryKey web | react-query, key `[domain, orgUnitId, ...]`, `enabled: !!orgId` |
| Icon tên chuỗi (`"Wallet"`) | `@/theme/icons` (thêm `lucide-react-native/icons/<tên>` nếu thiếu) |
| Bảng nhiều cột | Card / dòng dọc; danh sách dài dùng FlatList |
| Quyền `X_Management_View` | key ABP `VaOneApi.*` trong `src/permissions/rules.ts` |

## 3. Viết code
- Ghi nguồn web ở đầu file: `/** Bám theo web vaOnline2026: src/... */`.
- Chuỗi hiển thị: thêm đủ `vi.json` + `en.json` (dùng script node sửa JSON, không sửa tay dễ sai dấu phẩy).
- Logic tính toán / xử lý dữ liệu tách ra file thuần + unit test trong `__tests__/`.
- Chỉ lấy trường app hiển thị, không bê nguyên interface hàng trăm trường.

## 4. Kết thúc
Chạy skill `verify`. Trong báo cáo, liệt kê điểm **giả định chưa kiểm với server** (tên cột lọc, key quyền, cấu trúc body PUT...).
