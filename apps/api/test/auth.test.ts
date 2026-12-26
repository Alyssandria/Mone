import { describe, expect, it } from "vitest";
import { createOwner } from "../src/services/auth/owner";
import { appRouter } from "../src/routers";
import { OWNER, setUpApi } from "./testing";

const mone = setUpApi();
const { device } = mone;

describe("signing in", () => {
  it("lets the owner in with the right email and password", async () => {
    const phone = device();

    await phone.auth.login(OWNER);

    await expect(phone.auth.me()).resolves.toEqual({ email: "owner@example.com" });
  });
});

describe("the owner's email", () => {
  it("works whatever its capitals or stray spaces", async () => {
    const phone = device();

    await phone.auth.login({ ...OWNER, email: " OWNER@example.COM " });

    await expect(phone.auth.me()).resolves.toEqual({ email: "owner@example.com" });
  });
});

describe("setting up the owner", () => {
  it("is refused once Mone has one", async () => {
    await expect(createOwner(mone, { email: "second@example.com", password: "another passphrase" })).rejects.toThrow(
      "Mone already has an owner.",
    );
  });

  it.each([
    ["a password under 12 characters", { email: "new@example.com", password: "elevenchars" }, /at least 12 characters/],
    ["something that isn't an email", { email: "new-owner", password: "another passphrase" }, /valid email/],
  ])("is refused with %s", async (_what, credentials, problem) => {
    await expect(createOwner(mone, credentials)).rejects.toThrow(problem);
  });
});

describe("without a session", () => {
  const everythingElse = Object.keys(appRouter._def.procedures).filter((path) => path !== "auth.login");

  it.each(everythingElse)("%s is refused", async (path) => {
    const [area = "", procedure = ""] = path.split(".");
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the caller's types only allow procedure names known in advance
    const api = device() as unknown as Record<string, Record<string, (input?: unknown) => Promise<unknown>>>;

    await expect(api[area]?.[procedure]?.()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("failing to sign in", () => {
  it.each([
    ["password", { ...OWNER, password: "not the password" }],
    ["email", { ...OWNER, email: "stranger@example.com" }],
  ])("gives the same message when the %s is wrong, and no session", async (_wrong, credentials) => {
    const stranger = device();

    await expect(stranger.auth.login(credentials)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
      message: "Wrong email or password.",
    });
    await expect(stranger.auth.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("repeated failed logins", () => {
  const WRONG = { ...OWNER, password: "not the password" };
  const tooMany = { code: "TOO_MANY_REQUESTS", message: "Too many failed attempts. Try again in 15 minutes." };
  const fail = (credentials: typeof OWNER, ip?: string) =>
    expect(device(ip).auth.login(credentials)).rejects.toMatchObject({ code: "UNAUTHORIZED" });

  it("block an email after 5 failures, even from different addresses and with the right password", async () => {
    for (let n = 1; n <= 5; n++) {
      await fail(WRONG, `203.0.113.${n}`);
    }

    await expect(device("203.0.113.99").auth.login(OWNER)).rejects.toMatchObject(tooMany);
  });

  it("block an address after 5 failures, even with different emails", async () => {
    for (let n = 1; n <= 5; n++) {
      await fail({ ...WRONG, email: `guess${n}@example.com` });
    }

    await expect(device().auth.login(OWNER)).rejects.toMatchObject(tooMany);
    await expect(device("198.51.100.7").auth.login(OWNER)).resolves.not.toThrow();
  });

  it("are forgiven 15 minutes after the first, however often the block was hit", async () => {
    for (let n = 1; n <= 5; n++) {
      await fail(WRONG);
    }
    mone.advance({ minutes: 14 });
    await expect(device().auth.login(OWNER)).rejects.toMatchObject(tooMany);

    mone.advance({ minutes: 1 });

    await expect(device().auth.login(OWNER)).resolves.not.toThrow();
  });

  it("are forgotten after a successful login", async () => {
    for (let n = 1; n <= 4; n++) {
      await fail(WRONG);
    }
    await device().auth.login(OWNER);
    for (let n = 1; n <= 4; n++) {
      await fail(WRONG);
    }

    await expect(device().auth.login(OWNER)).resolves.not.toThrow();
  });
});

describe("staying signed in", () => {
  it("ends after 30 days without use", async () => {
    const phone = device();
    await phone.auth.login(OWNER);

    mone.advance({ days: 30 });

    await expect(phone.auth.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("lasts another 30 days each time the device is used", async () => {
    const phone = device();
    await phone.auth.login(OWNER);
    mone.advance({ days: 20 });
    await phone.auth.me();

    mone.advance({ days: 25 });

    await expect(phone.auth.me()).resolves.toEqual({ email: OWNER.email });
  });
});

describe("signing out", () => {
  it("ends only this device's session", async () => {
    const [phone, laptop] = [device(), device()];
    await phone.auth.login(OWNER);
    await laptop.auth.login(OWNER);

    await phone.auth.logout();

    await expect(phone.auth.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(laptop.auth.me()).resolves.toEqual({ email: OWNER.email });
  });

  it("of all devices cuts off a lost phone too", async () => {
    const [lostPhone, laptop] = [device(), device()];
    await lostPhone.auth.login(OWNER);
    await laptop.auth.login(OWNER);

    await laptop.auth.logoutAll();

    await expect(lostPhone.auth.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(laptop.auth.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

describe("changing the password", () => {
  const NEW = "a brand new passphrase";

  it("replaces the old password", async () => {
    const phone = device();
    await phone.auth.login(OWNER);

    await phone.auth.changePassword({ currentPassword: OWNER.password, newPassword: NEW });

    await expect(device().auth.login(OWNER)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(device().auth.login({ ...OWNER, password: NEW })).resolves.not.toThrow();
  });

  it("signs out every other device, since the old password may have leaked", async () => {
    const [phone, other] = [device(), device()];
    await phone.auth.login(OWNER);
    await other.auth.login(OWNER);

    await phone.auth.changePassword({ currentPassword: OWNER.password, newPassword: NEW });

    await expect(other.auth.me()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(phone.auth.me()).resolves.toEqual({ email: OWNER.email });
  });

  it("is refused when the current password is wrong", async () => {
    const phone = device();
    await phone.auth.login(OWNER);

    await expect(phone.auth.changePassword({ currentPassword: "a wrong guess", newPassword: NEW })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Your current password is wrong.",
    });
    await expect(device().auth.login(OWNER)).resolves.not.toThrow();
  });

  it("is refused when the new password is under 12 characters", async () => {
    const phone = device();
    await phone.auth.login(OWNER);

    await expect(
      phone.auth.changePassword({ currentPassword: OWNER.password, newPassword: "elevenchars" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(device().auth.login(OWNER)).resolves.not.toThrow();
  });
});
