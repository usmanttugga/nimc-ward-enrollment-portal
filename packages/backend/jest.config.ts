import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: ".",
  testMatch: [
    "<rootDir>/tests/**/*.test.ts",
    "<rootDir>/src/**/*.test.ts"
  ],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1"
  },
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: {
          extends: "../../tsconfig.base.json",
          compilerOptions: {
            outDir: "dist",
            rootDir: "."
          }
        }
      }
    ]
  },
  clearMocks: true,
  collectCoverageFrom: ["src/**/*.ts", "!src/server.ts"]
};

export default config;
