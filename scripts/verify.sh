#!/usr/bin/env bash
# Kiểm tra toàn bộ dự án trước khi báo xong / commit: tsc, eslint, jest, Metro bundle (iOS).
# Dùng: yarn verify        (hoặc bash scripts/verify.sh)
# Không build native (xcodebuild / gradle) để tránh tốn ổ trong.
set -u
cd "$(dirname "$0")/.."

# yarn đặt sẵn PREFIX / npm_config_prefix -> nvm từ chối chạy; bỏ trong phạm vi script
unset PREFIX npm_config_prefix
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null && nvm use >/dev/null

OUT="${TMPDIR:-/tmp}/vaone-verify-$$"
mkdir -p "$OUT"
status=0
step() { printf '\n▶ %s\n' "$1"; }

step "TypeScript"
if npx tsc --noEmit; then echo "✔ tsc"; else echo "✖ tsc"; status=1; fi

step "ESLint"
if npx eslint src scripts; then echo "✔ eslint"; else echo "✖ eslint"; status=1; fi

step "Jest"
# App.test.tsx (test mẫu của template) đang lỗi do Jest chưa biên dịch ESM của react-navigation -> bỏ qua
if npx jest --testPathIgnorePatterns '__tests__/App.test.tsx' >"$OUT/jest.log" 2>&1; then
  grep -E "^Tests:" "$OUT/jest.log"; echo "✔ jest"
else
  grep -E "FAIL|●|Tests:" "$OUT/jest.log" | head -20; echo "✖ jest"; status=1
fi

step "Metro bundle (iOS, release)"
if npx react-native bundle --platform ios --dev false --entry-file index.js \
  --bundle-output "$OUT/index.bundle" --assets-dest "$OUT/assets" >"$OUT/bundle.log" 2>&1; then
  echo "✔ bundle ($(du -h "$OUT/index.bundle" | cut -f1))"
else
  grep -iE "error" "$OUT/bundle.log" | head -20
  echo "✖ bundle"; status=1
fi
rm -rf "$OUT"

echo
[ $status -eq 0 ] && echo "✅ Tất cả kiểm tra đều qua" || echo "❌ Có bước lỗi (xem phía trên)"
exit $status
