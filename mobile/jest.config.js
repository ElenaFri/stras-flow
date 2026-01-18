module.exports = {
  preset: 'react-native',
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|expo|@expo|react-native-maps|@react-navigation|react-native-toast-message)/)'
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: [
    '**/__tests__/**/*.{js,jsx,ts,tsx}',
    '**/?(*.)+(spec|test).{js,jsx,ts,tsx}'
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/types.ts',
    '!src/**/__tests__/**',
    '!src/components/**',
    '!src/styles.tsx',
    '!src/navigation/**', // Navigation components (UI uniquement)
    '!src/utils/equipmentHelpers.ts', // Utilitaire complexe bas-niveau
  ],
  coverageReporters: ['text', 'lcov', 'cobertura', 'html'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^react-native$': 'react-native-web',
    '^.+\\.(png|jpg|jpeg|gif|webp|svg)$': '<rootDir>/__mocks__/fileMock.js',
    '^@expo/vector-icons/(.*)$': '<rootDir>/__mocks__/expoIconsMock.js',
  }
};
