import { sql } from "@mone/db";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createApp } from "../src/app";
import { OWNER, setUpApi } from "./testing";

const mone = setUpApi();

/** Runs the real Express app on a free port and returns a way to call it. */
async function startServer({ secureCookies = true } = {}) {
  const server = createApp({ db: mone.db, now: mone.now, secureCookies }).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  onTestFinished(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The test server isn't listening on a port.");
  }
  const url = `http://127.0.0.1:${address.port}/trpc`;
  const post = (path: string, headers: Record<string, string>, body?: unknown) =>
    fetch(`${url}/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return {
    login: (credentials = OWNER, headers: Record<string, string> = {}) => post("auth.login", headers, credentials),
    logout: (cookie: string) => post("auth.logout", { cookie }),
    me: (cookie: string) => fetch(`${url}/auth.me`, { headers: { cookie } }),
  };
}

const setCookie = (response: Response) => response.headers.getSetCookie()[0] ?? "";
const nameAndValue = (response: Response) => setCookie(response).split(";")[0] ?? "";

describe("the session cookie", () => {
  it("is hidden from scripts, stays on this site, needs HTTPS and lasts 30 days", async () => {
    const server = await startServer();

    const attributes = setCookie(await server.login()).split("; ").slice(1);

    expect(attributes).toEqual(
      expect.arrayContaining(["HttpOnly", "SameSite=Strict", "Secure", "Path=/", "Expires=Fri, 15 Jan 2027 02:00:00 GMT"]),
    );
  });

  it("works without HTTPS in development", async () => {
    const server = await startServer({ secureCookies: false });

    const cookie = setCookie(await server.login());

    expect(cookie).toMatch(/^mone_session=/);
    expect(cookie).not.toMatch(/secure/i);
  });

  it("keeps the browser signed in until it signs out", async () => {
    const server = await startServer();
    const cookie = nameAndValue(await server.login());
    const me = await server.me(cookie);
    expect(await me.json()).toEqual({ result: { data: { email: "owner@example.com" } } });

    const signedOut = await server.logout(cookie);

    expect(setCookie(signedOut)).toContain("Expires=Thu, 01 Jan 1970");
    expect((await server.me(cookie)).status).toBe(401);
  });

  it("is sent again with a later expiry when the session renews", async () => {
    const server = await startServer();
    const cookie = nameAndValue(await server.login());
    mone.advance({ days: 10 });

    const me = await server.me(cookie);

    expect(nameAndValue(me)).toBe(cookie);
    expect(setCookie(me)).toContain("Expires=Mon, 25 Jan 2027 02:00:00 GMT");
  });
});

describe("the failed-login limit over HTTP", () => {
  it("can't be dodged by faking the sender's address", async () => {
    const server = await startServer();
    for (let n = 1; n <= 5; n++) {
      const guess = { email: `guess${n}@example.com`, password: "not the password" };
      expect((await server.login(guess, { "x-forwarded-for": `198.51.100.${n}` })).status).toBe(401);
    }

    expect((await server.login(OWNER, { "x-forwarded-for": "198.51.100.99" })).status).toBe(429);
  });
});

describe("when the database fails", () => {
  it("logs the reason and tells the browser nothing about it, nor puts the owner's email in either", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => log.mockRestore());
    const server = await startServer();
    await mone.db.execute(sql`drop table login_attempts`);

    const response = await server.login();

    expect(response.status).toBe(500);
    const body = await response.text();
    expect(body).toContain("Something went wrong in Mone. Try again.");
    expect(body).not.toMatch(/login_attempts|owner@example|stack/);
    const logged = log.mock.calls.flat().join(" ");
    expect(logged).toContain('auth.login failed');
    expect(logged).toContain('relation "login_attempts" does not exist');
    expect(logged).not.toContain("owner@example");
  });
});
