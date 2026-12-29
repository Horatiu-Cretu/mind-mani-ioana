import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Legea cere dovada alegerii și momentul ei. Păstrăm doar un id întâmplător, alegerea și data.
export const salveazaConsimtamant = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        alegere: z.enum(["accept", "refuz"]),
        versiune: z.number().int().min(1).max(1000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { baza } = await import("./db.server");
    await (
      await baza()
    ).query(
      "insert into consimtaminte (id, alegere, versiune) values ($1,$2,$3) on conflict (id) do nothing",
      [data.id, data.alegere, data.versiune],
    );
    return { ok: true };
  });
