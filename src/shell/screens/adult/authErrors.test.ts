import { describe, expect, it } from "vitest";
import { authErrorKey } from "./authErrors";

describe("authErrorKey", () => {
  it("recognises the usual Supabase auth errors", () => {
    expect(authErrorKey("Invalid login credentials")).toBe("credentials");
    expect(authErrorKey("User already registered")).toBe("exists");
    expect(authErrorKey("Email not confirmed")).toBe("unconfirmed");
    expect(authErrorKey("email rate limit exceeded")).toBe("rate");
    expect(authErrorKey("For security purposes, you can only request this after 42 seconds.")).toBe("rate");
    expect(authErrorKey("Failed to fetch")).toBe("network");
    expect(authErrorKey("Password should be at least 6 characters.")).toBe("weak");
    expect(authErrorKey('Email address "a@b" is invalid')).toBe("email");
    expect(authErrorKey("Something odd")).toBe("other");
  });
});
