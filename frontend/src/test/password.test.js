import { describe, expect, it } from "vitest";
import { passwordStrength } from "@/lib/password";

describe("passwordStrength", () => {
  it("rates a short lowercase password as weak", () => expect(passwordStrength("abc")).toBe(0));
  it("rates a long mixed password with digit and symbol as strongest", () =>
    expect(passwordStrength("Maanak@2026")).toBe(4));
});
