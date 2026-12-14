import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ENV_PATH = path.resolve(__dirname, "../../.env");

// Load .env from backend root regardless of current working directory
dotenv.config({ path: ENV_PATH, override: true });

export function reloadEnv(): void {
  dotenv.config({ path: ENV_PATH, override: true });
}

export interface AppConfig {
  port: number;
  frontendOrigin: string;
  allowFreeFallback: boolean;
  hasFalKey: boolean;
  getFalKey: () => string | undefined;
}

export const config: AppConfig = {
  port: Number(process.env.PORT) || 3001,
  frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
  allowFreeFallback: process.env.ALLOW_FREE_FALLBACK !== "false",
  get hasFalKey(): boolean {
    return Boolean(process.env.FAL_KEY && process.env.FAL_KEY.trim().length > 0);
  },
  getFalKey(): string | undefined {
    const key = process.env.FAL_KEY?.trim();
    return key && key.length > 0 ? key : undefined;
  },
};
