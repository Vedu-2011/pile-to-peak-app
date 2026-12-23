import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [{ ignores: ["open-data/**", "out/**", ".next/**", ".netlify/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] }, ...next, ...ts];
export default config;
