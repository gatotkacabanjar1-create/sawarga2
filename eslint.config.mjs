import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'api/**/*', '.vercel/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
