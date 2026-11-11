import { describe, expect, it } from "vitest";
import { gasesteSlot, momentLocal, sloturiDisponibile } from "@/lib/sloturi";

describe("sloturi", () => {
  it("convertește ora României corect de ambele părți ale trecerii la ora de iarnă", () => {
    // 25 oct 2026, ora 04:00 se dă înapoi la 03:00 (UTC+3 → UTC+2)
    expect(momentLocal("2026-10-24", "12:00").toISOString()).toBe("2026-10-24T09:00:00.000Z");
    expect(momentLocal("2026-10-25", "12:00").toISOString()).toBe("2026-10-25T10:00:00.000Z");
    expect(momentLocal("2027-03-28", "12:00").toISOString()).toBe("2027-03-28T09:00:00.000Z");
  });

  it("respectă preavizul de 12h și fereastra de rezervare", () => {
    // Luni 26 oct 2026, 06:00 ora României
    const acum = momentLocal("2026-10-26", "06:00");
    const sloturi = sloturiDisponibile(acum);
    // Luni 17:00 e la 11h distanță, sub preaviz
    expect(gasesteSlot("2026-10-26T17:00", 180, acum)).toBeNull();
    expect(gasesteSlot("2026-10-27T09:00", 180, acum)).not.toBeNull();
    // Vineri e liber
    expect(sloturi.some((s) => s.data === "2026-10-30")).toBe(false);
    expect(sloturi.every((s) => s.sfarsit <= "21:00")).toBe(true);
  });

  it("deschide 90 de zile calendaristice, cu ultima zi inclusă întreagă", () => {
    // Miercuri 11 nov 2026, 10:00: +90 zile = marți 9 feb 2027
    const acum = momentLocal("2026-11-11", "10:00");
    const sloturi = sloturiDisponibile(acum);
    expect(sloturi.some((s) => s.data > "2026-12-09")).toBe(true);
    // Slotul de 12:00 e după ora curentă, dar ziua e inclusă întreagă
    expect(sloturi.at(-1)?.id).toBe("2027-02-09T12:00");
    expect(sloturi.some((s) => s.data > "2027-02-09")).toBe(false);
  });

  it("împarte blocul de 3h în două intervale de 1h30 pentru semipermanent", () => {
    const acum = momentLocal("2026-10-26", "06:00");
    const marti = sloturiDisponibile(acum, 90).filter((x) => x.data === "2026-10-27");
    expect(marti.map((x) => `${x.ora}-${x.sfarsit}`)).toEqual([
      "09:00-10:30",
      "10:30-12:00",
      "12:00-13:30",
      "13:30-15:00",
    ]);
    // Ora 10:30 există doar pentru semipermanent
    expect(gasesteSlot("2026-10-27T10:30", 90, acum)).not.toBeNull();
    expect(gasesteSlot("2026-10-27T10:30", 180, acum)).toBeNull();
  });

  it("nu oferă zilele blocate", () => {
    const acum = momentLocal("2026-12-15", "08:00");
    expect(
      sloturiDisponibile(acum).some((s) => s.data >= "2026-12-24" && s.data <= "2027-01-02"),
    ).toBe(false);
  });
});
