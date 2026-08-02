/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  LINE_LOGIN_CHANNEL_ID?: string;
  LINE_MESSAGING_CHANNEL_SECRET?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

const JSON_HEADERS = {
  "content-type": "application/json; charset=UTF-8",
  "cache-control": "no-store",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

const DEMO_STATE_ID = "default";
const DEMO_STATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS community_demo_state (
  id TEXT PRIMARY KEY NOT NULL,
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;

async function ensureDemoStateTable(env: Env): Promise<void> {
  await env.DB.prepare(DEMO_STATE_TABLE_SQL).run();
}

async function getDemoState(env: Env): Promise<Response> {
  if (!env.DB) return json({ error: "d1_not_configured" }, 503);
  try {
    await ensureDemoStateTable(env);
    const row = await env.DB
      .prepare("SELECT state_json, updated_at FROM community_demo_state WHERE id = ?")
      .bind(DEMO_STATE_ID)
      .first<{ state_json: string; updated_at: string }>();
    return json({
      state: row ? JSON.parse(row.state_json) : null,
      updatedAt: row?.updated_at ?? null,
      persistence: "d1",
    });
  } catch {
    return json({ error: "d1_read_failed" }, 503);
  }
}

async function putDemoState(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "d1_not_configured" }, 503);

  let payload: { state?: unknown };
  try {
    payload = await request.json() as { state?: unknown };
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (!payload.state || typeof payload.state !== "object" || Array.isArray(payload.state)) {
    return json({ error: "invalid_state" }, 400);
  }

  const stateJson = JSON.stringify(payload.state);
  if (stateJson.length > 1_500_000) return json({ error: "state_too_large" }, 413);
  const updatedAt = new Date().toISOString();

  try {
    await ensureDemoStateTable(env);
    await env.DB
      .prepare(`INSERT INTO community_demo_state (id, state_json, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`)
      .bind(DEMO_STATE_ID, stateJson, updatedAt)
      .run();
    return json({ ok: true, persistence: "d1", updatedAt });
  } catch {
    return json({ error: "d1_write_failed" }, 503);
  }
}

async function verifyLiffIdToken(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.LINE_LOGIN_CHANNEL_ID) return json({ error: "line_login_not_configured" }, 503);

  let payload: { idToken?: unknown };
  try {
    payload = await request.json() as { idToken?: unknown };
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (typeof payload.idToken !== "string" || payload.idToken.length < 20 || payload.idToken.length > 12000) {
    return json({ error: "invalid_id_token" }, 400);
  }

  const form = new URLSearchParams({
    id_token: payload.idToken,
    client_id: env.LINE_LOGIN_CHANNEL_ID,
  });
  const response = await fetch("https://api.line.me/oauth2/v2.1/verify", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form,
  });
  if (!response.ok) return json({ error: "line_id_token_rejected" }, 401);

  const verified = await response.json() as {
    sub?: string;
    name?: string;
    picture?: string;
    email?: string;
  };
  if (!verified.sub) return json({ error: "line_user_missing" }, 401);
  return json({
    authenticated: true,
    user: {
      userId: verified.sub,
      displayName: verified.name ?? "LINEユーザー",
      pictureUrl: verified.picture ?? null,
      email: verified.email ?? null,
    },
  });
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i += 1) result |= a[i] ^ b[i];
  return result === 0;
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function verifyWebhookSignature(body: string, signature: string, secret: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  return constantTimeEqual(digest, base64ToBytes(signature));
}

async function receiveLineWebhook(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const secret = env.LINE_MESSAGING_CHANNEL_SECRET;
  const signature = request.headers.get("x-line-signature");
  if (!secret || !signature) return json({ error: "webhook_not_configured" }, 503);

  const body = await request.text();
  try {
    if (!await verifyWebhookSignature(body, signature, secret)) return json({ error: "invalid_signature" }, 401);
    const eventPayload = JSON.parse(body) as { events?: unknown[] };
    // 受信と署名検証までを先に安定させ、返信・通知処理は次段で追加する。
    return json({ ok: true, receivedEvents: Array.isArray(eventPayload.events) ? eventPayload.events.length : 0 });
  } catch {
    return json({ error: "invalid_webhook_payload" }, 400);
  }
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    if (url.pathname === "/api/demo/state") {
      return request.method === "GET" ? getDemoState(env) : putDemoState(request, env);
    }

    if (url.pathname === "/api/line/liff/verify") {
      return verifyLiffIdToken(request, env);
    }
    if (url.pathname === "/api/line/webhook") {
      return receiveLineWebhook(request, env);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;
