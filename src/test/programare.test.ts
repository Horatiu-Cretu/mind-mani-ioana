import { describe, expect, it } from "vitest";
import { PROGRAM } from "./program-de-test";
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
    const sloturi = sloturiDisponibile(PROGRAM, acum);
    // Luni 17:00 e la 11h distanță, sub preaviz
    expect(gasesteSlot(PROGRAM, "2026-10-26T17:00", 180, acum)).toBeNull();
    expect(gasesteSlot(PROGRAM, "2026-10-27T09:00", 180, acum)).not.toBeNull();
    // Vineri e liber
    expect(sloturi.some((s) => s.data === "2026-10-30")).toBe(false);
  });

  it("deschide 90 de zile calendaristice, cu ultima zi inclusă întreagă", () => {
    // Miercuri 11 nov 2026, 10:00: +90 zile = marți 9 feb 2027
    const acum = momentLocal("2026-11-11", "10:00");
    const sloturi = sloturiDisponibile(PROGRAM, acum);
    expect(sloturi.some((s) => s.data > "2026-12-09")).toBe(true);
    // Slotul de 12:00 e după ora curentă, dar ziua e inclusă întreagă
    expect(sloturi.at(-1)?.id).toBe("2027-02-09T12:00");
    expect(sloturi.some((s) => s.data > "2027-02-09")).toBe(false);
  });

  it("împarte blocul de 3h în două intervale de 1h30 pentru semipermanent", () => {
    const acum = momentLocal("2026-10-26", "06:00");
    const marti = sloturiDisponibile(PROGRAM, acum, 90).filter((x) => x.data === "2026-10-27");
    expect(marti.map((x) => `${x.ora}-${x.sfarsit}`)).toEqual([
      "09:00-10:30",
      "10:30-12:00",
      "12:00-13:30",
      "13:30-15:00",
    ]);
    // Ora 10:30 există doar pentru semipermanent
    expect(gasesteSlot(PROGRAM, "2026-10-27T10:30", 90, acum)).not.toBeNull();
    expect(gasesteSlot(PROGRAM, "2026-10-27T10:30", 180, acum)).toBeNull();
  });

  it("o dată cu ore proprii înlocuiește programul obișnuit doar în ziua aceea", () => {
    const acum = momentLocal("2026-10-26", "06:00");
    const program = {
      ...PROGRAM,
      zile: {
        "2026-10-27": [{ de: 600, pana: 690 }],
        "2026-11-03": [],
        "2026-10-30": [{ de: 480, pana: 860 }],
      },
    };
    const ore = (data: string, durata: number) =>
      sloturiDisponibile(program, acum, durata)
        .filter((s) => s.data === data)
        .map((s) => `${s.ora}-${s.sfarsit}`);
    expect(ore("2026-10-27", 180)).toEqual([]);
    expect(ore("2026-10-27", 90)).toEqual(["10:00-11:30"]);
    expect(ore("2026-11-03", 90)).toEqual([]);
    expect(ore("2026-11-10", 180)).toEqual(["09:00-12:00", "12:00-15:00"]);
    // Un bloc de 6h20 pe o zi altfel liberă dă două programări de 3h
    expect(ore("2026-10-30", 180)).toEqual(["08:00-11:00", "11:00-14:00"]);
  });
});
