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
        ],
      },
    ],
  },
  overrides: [
    {
      files: ['src/theme/icons.ts'],
      rules: { 'no-restricted-imports': 'off' },
    },
  ],
};
