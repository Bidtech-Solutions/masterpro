import { describe, expect, it } from "vitest";

import { generateInitialPassword } from "./agent-credentials";

describe("generateInitialPassword", () => {
  it("memenuhi aturan password dan menghasilkan nilai berbeda", () => {
    const password = generateInitialPassword();

    expect(password).toMatch(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[^\w\s]).{8,72}$/);
    expect(generateInitialPassword()).not.toBe(password);
  });
});
