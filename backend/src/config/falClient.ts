import { createFalClient, type FalClient } from "@fal-ai/client";
import { config } from "./env.js";

let cachedClient: FalClient | null = null;
let cachedKeySignature: string | undefined;

export class MissingApiKeyError extends Error {
  readonly status = 503;
  readonly code = "MISSING_FAL_KEY";

  constructor() {
    super(
      "FAL_KEY is not configured. Please add your fal.ai API key (with AGENT permissions) to backend/.env and restart the server."
    );
    this.name = "MissingApiKeyError";
  }
}

/**
 * Returns a configured FalClient instance using FAL_KEY from server environment variables.
 * Never exposes or logs credentials.
 */
export function getFalClient(): FalClient {
  const key = config.getFalKey();
  if (!key) {
    throw new MissingApiKeyError();
  }

  // Re-create only if key changed (e.g., during tests)
  if (!cachedClient || cachedKeySignature !== key) {
    cachedClient = createFalClient({
      credentials: key,
    });
    cachedKeySignature = key;
  }

  return cachedClient;
}
