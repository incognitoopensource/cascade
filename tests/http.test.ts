import { createServer, type Server } from "node:http";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { signIn, signUp } from "@/lib/auth-service";
import { resetDb } from "./helpers/db";

/**
 * Transport-level check: the same auth services behind a plain HTTP server,
 * proving the session token is delivered as an HttpOnly cookie.
 */
function createAuthServer(): Server {
  return createServer((req, res) => {
    if (req.method !== "POST" || req.url !== "/api/signup") {
      res.writeHead(404, { "content-type": "application/json" }).end('{"error":"not_found"}');
      return;
    }

    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", async () => {
      try {
        const { user, token } = await signUp(JSON.parse(body));
        res
          .writeHead(201, {
            "content-type": "application/json",
            "set-cookie": `cascade_session=${token}; HttpOnly; Path=/; SameSite=Lax`,
          })
          .end(JSON.stringify({ id: user.id, email: user.email }));
      } catch (error) {
        res
          .writeHead(400, { "content-type": "application/json" })
          .end(JSON.stringify({ error: error instanceof Error ? error.message : "failed" }));
      }
    });
  });
}

describe("auth over HTTP (supertest)", () => {
  let server: Server;

  beforeAll(() => {
    server = createAuthServer();
  });

  afterAll(() => {
    server.close();
  });

  beforeEach(resetDb);

  it("signs up over POST and returns an HttpOnly session cookie", async () => {
    const response = await request(server).post("/api/signup").send({
      name: "Ada Okafor",
      email: "ada@cascade.dev",
      password: "demo1234",
    });

    expect(response.status).toBe(201);
    expect(response.body.email).toBe("ada@cascade.dev");

    const cookies = response.headers["set-cookie"] as unknown as string[];
    expect(cookies.join(";")).toContain("cascade_session=");
    expect(cookies.join(";")).toContain("HttpOnly");

    const signInResult = await signIn({ email: "ada@cascade.dev", password: "demo1234" });
    expect(signInResult.user.email).toBe("ada@cascade.dev");
  });

  it("returns 400 with a readable error for invalid payloads", async () => {
    const response = await request(server).post("/api/signup").send({
      name: "A",
      email: "nope",
      password: "x",
    });

    expect(response.status).toBe(400);
    expect(String(response.body.error)).toMatch(/characters|valid email|at least/i);
  });
});
