import { afterEach, describe, expect, it, vi } from "vitest";
import { trimiteEmail } from "@/lib/email.server";

// Cererea către Resend trebuie să rămână aceeași ca înainte de mutarea pe helperul comun
describe("trimiteEmail", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("trimite către Resend aceeași cerere ca formularul cu poze", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("BOOKING_EMAIL_FROM", "");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "email_1" })));
    vi.stubGlobal("fetch", fetchMock);

    const atasament = {
      filename: "inspiratie-1.jpg",
      content: "QUJD",
      content_type: "image/jpeg",
      content_id: "poza-1",
    };
    const id = await trimiteEmail({
      to: "ioana@example.com",
      subject: "Cerere nouă: Ana",
      html: "<p>html</p>",
      text: "text",
      attachments: [atasament],
    });

    expect(id).toBe("email_1");
    expect(fetchMock).toHaveBeenCalledWith("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer re_test", "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "Mind & Mani <onboarding@resend.dev>",
        to: ["ioana@example.com"],
        subject: "Cerere nouă: Ana",
        html: "<p>html</p>",
        text: "text",
        attachments: [atasament],
      }),
    });
  });

  it("aruncă o eroare clară când Resend refuză", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("bad", { status: 422 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      trimiteEmail({ to: "ioana@example.com", subject: "s", html: "h", text: "t" }),
    ).rejects.toThrow("Nu am putut trimite emailul acum");
  });
});
