import { afterEach, describe, expect, it, vi } from "vitest";
import { handleRequest } from "../src/worker/fetch";

const login = () => handleRequest(new Request("http://localhost/api/auth/login", { method: "POST" }));
const errorOf = async (r: Response) => ((await r.json()) as { error: string }).error;

describe("deployment configuration errors", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("names the missing variable instead of failing with an empty 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("TURSO_DATABASE_URL", "");
    const res = await login();
    expect(res.status).toBe(503);
    expect(await errorOf(res)).toContain("TURSO_DATABASE_URL is not set");
  });

  it("rejects a local file database on Vercel without echoing its value", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("TURSO_DATABASE_URL", "file:local.db");
    const error = await errorOf(await login());
    expect(error).toContain("must be a libsql:// Turso URL");
    expect(error).not.toContain("local.db");
  });
});
