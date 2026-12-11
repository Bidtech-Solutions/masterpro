import { afterEach, describe, expect, it, vi } from "vitest";

import { refreshSession } from "./client";
import { saveDownload } from "./download";
import { downloadInvoicePDF } from "./payouts";

vi.mock("./client", () => ({ refreshSession: vi.fn() }));
vi.mock("./download", () => ({ saveDownload: vi.fn() }));

const payout = { id: "payout-1", invoice_no: "20261209/001/0001/REFERRAL/MASTERPRO" };

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

describe("downloadInvoicePDF", () => {
  it("refreshes an expired session once and saves the PDF using the existing invoice number", async () => {
    const expired = Response.json({ error: { code: "TOKEN_EXPIRED" } }, { status: 401 });
    const pdf = new Response("%PDF-1.7", { headers: { "Content-Type": "application/pdf" } });
    const fetch = vi.fn().mockResolvedValueOnce(expired).mockResolvedValueOnce(pdf);
    vi.stubGlobal("fetch", fetch);
    vi.mocked(refreshSession).mockResolvedValue(true);

    await downloadInvoicePDF(payout);

    expect(refreshSession).toHaveBeenCalledOnce();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenLastCalledWith("/api/v1/payouts/payout-1/invoice.pdf", {
      credentials: "include",
      headers: { Accept: "application/pdf", "X-Requested-With": "XMLHttpRequest" },
    });
    expect(saveDownload).toHaveBeenCalledWith(pdf, "20261209-001-0001-REFERRAL-MASTERPRO.pdf");
  });

  it("does not save a response that is not a PDF", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "not found" })));

    await expect(downloadInvoicePDF(payout)).rejects.toThrow();

    expect(saveDownload).not.toHaveBeenCalled();
    expect(refreshSession).not.toHaveBeenCalled();
  });
});
