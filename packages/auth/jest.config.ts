import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/src/**/*.spec.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.spec.ts',
    '!src/**/index.ts',
    '!src/**/*.interface.ts',
    '!src/**/*.type.ts',
  ],
  coverageDirectory: './coverage',
  coverageThreshold: {
    // Note: Some files like refresh-token.service.ts are in apps/api and tested separately
    './src/services/password.service.ts': {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
    './src/services/token.service.ts': {
      branches: 75,
      functions: 100,
      lines: 100,
      statements: 100,
    },
    './src/casl/ability.factory.ts': {
      branches: 50,
      functions: 83,
      lines: 95,
      statements: 93,
    },
    './src/guards/policies.guard.ts': {
      branches: 87,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },
  moduleFileExtensions: ['js', 'json', 'ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: {
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
        },
      },
    ],
  },
  moduleNameMapper: {
    '^nanoid$': '<rootDir>/__mocks__/nanoid.ts',
    '^@xidoke/types$': '<rootDir>/../../packages/types/src/index.ts',
    '^@xidoke/api-standards$': '<rootDir>/../../packages/api-standards/src/index.ts',
    '^@xidoke/database$': '<rootDir>/../../packages/database/src/index.ts',
  },
};

export default config;
