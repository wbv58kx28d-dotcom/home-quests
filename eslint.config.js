// A small rule set: catches real mistakes (duplicate keys, unreachable code, bad typeof, ...) without
// fighting the code's compact style. The site's classic scripts share globals, so no-undef stays off.
import js from '@eslint/js';
import globals from 'globals';

const common = {
  ...js.configs.recommended.rules,
  'no-undef': 'off',
  'no-unused-vars': 'off',
  'no-empty': ['error', { allowEmptyCatch: true }],
  'no-redeclare': 'off',
  'no-cond-assign': ['error', 'except-parens'],
};

export default [
  { ignores: ['node_modules/**', 'art-src/**', 'art/**'] },
  {
    files: ['*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: globals.browser },
    rules: common,
  },
  {
    files: [
      'app.js',
      'util.js',
      'core.js',
      'board.js',
      'creator.js',
      'admin.js',
      'travel.js',
      'treasure.js',
      'nav.js',
      'town.js',
      'combat.js',
      'lab.js',
      'editor.js',
      'config.js',
      'rules.js',
      'eslint.config.js',
    ],
    languageOptions: { sourceType: 'module' },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.node },
    rules: common,
  },
];
