import js from '@eslint/js';
import globals from 'globals';
import sonarjs from 'eslint-plugin-sonarjs';

export default [
    // Spikes, mockups and tests are development tools and mix browser and Node code.
    { ignores: ['node_modules/', '.github/', 'debug/dev/', 'spikes/', 'tests/', 'mockups/'] },
    {
        files: ['**/*.js'],
        plugins: { sonarjs },
        languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.browser, SillyTavern: 'readonly' } },
        rules: {
            ...js.configs.recommended.rules,
            'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
            'prefer-const': 'warn',
            'no-var': 'error',
            'sonarjs/cognitive-complexity': 'warn',
            'max-params': ['warn', 7],
        },
    },
];
