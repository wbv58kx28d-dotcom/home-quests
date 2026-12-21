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
  // root files are ES modules, except the classic scripts that index.html loads with <script src>
  {
    files: ['*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.browser },
    rules: common,
  },
  {
    files: [
      'data.js',
      'look.js',
      'world.js',
      'worldtry.js',
      'map.js',
      'roads.js',
      'shop.js',
      'battle.js',
      'mgbank.js',
      'mapart.js',
      'a11y.js',
    ],
    languageOptions: { sourceType: 'script' },
  },
  {
    files: ['tests/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.node },
    rules: common,
  },
  {
    // the robot players: node, with pieces that run in the page
    files: ['tests/play/*'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: common,
  },
];
