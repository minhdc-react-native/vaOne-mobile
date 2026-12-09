module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'lucide-react-native',
            message:
              "Import icon qua '@/theme/icons' (import cả gói sẽ thêm ~1,8 MB vào bundle).",
          },
          {
            name: 'react-native',
            importNames: ['Alert'],
            message:
              "Dùng appAlert từ '@/components/common/appAlert' (hộp thoại của app, có trạng thái + chờ async).",
          },
        ],
      },
    ],
  },
  overrides: [
    {
      files: [
        'src/theme/icons.ts',
        'src/components/common/appAlert.ts',
        '__tests__/appAlert.test.ts',
      ],
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
};
