// Only one rule: every name must be defined. While code moves between modules, this catches a function still
// called by a name that's no longer in scope (which would only fail when someone clicks that button).
import globals from 'globals';

export default [
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, THREE: 'readonly' },
    },
    rules: { 'no-undef': 'error' },
  },
];
