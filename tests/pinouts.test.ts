import { describe, expect, it } from "vitest";
import { PARTS } from "@/core/parts";
import { ECU_PINOUTS, SENSOR_PINOUTS, ecuPinout } from "@/core/pinouts";

describe("pinouts from the manuals", () => {
  it("gives every ECU pin once, with a function and a source", () => {
    for (const p of ECU_PINOUTS) {
      const pins = p.pins.map(([pin]) => pin);
      expect(new Set(pins).size, p.id).toBe(pins.length);
      for (const [, func] of p.pins) expect(func.trim(), p.id).not.toBe("");
      expect(p.source, p.id).not.toBe("");
    }
  });

  it("has the pin counts the manuals give", () => {
    const count = (id: string): number => ECU_PINOUTS.find((p) => p.id === id)?.pins.length ?? 0;
    expect(count("fueltech-ft450-a")).toBe(26);
    expect(count("fueltech-ft300")).toBe(24);
    expect(count("octtane-t1-g3")).toBe(35);
    expect(count("fueltech-ft550-b")).toBe(26);
    expect(count("megaspeed-ms3x-1")).toBe(35);
    expect(count("megaspeed-ms3x-2")).toBe(35);
    expect(count("megaspeed-ms2x")).toBe(35);
    expect(count("fueltech-ft470")).toBe(44);
    expect(count("fueltech-ft600-700-a")).toBe(34);
    expect(count("fueltech-ft600-700-b")).toBe(34);
    expect(count("fueltech-ft700-c")).toBe(26);
  });

  it("ties every sensor pinout to parts that exist, with one signal pin", () => {
    const ids = new Set(PARTS.map((p) => p.id));
    for (const s of SENSOR_PINOUTS) {
      for (const part of s.parts) expect(ids.has(part), `${s.id} → ${part}`).toBe(true);
      expect(s.pins.filter(([, role]) => role === "signal").length, s.id).toBe(1);
    }
  });
});

describe("the Mega Speed notes", () => {
  it("ride with every Mega Speed plug, in the manual's order", () => {
    for (const id of ["megaspeed-ms3x-1", "megaspeed-ms3x-2", "megaspeed-ms2x"]) {
      const p = ecuPinout(id);
      expect(p?.notes?.length).toBe(7);
      expect(p?.notes?.[0]).toMatch(/pretos são terras digitais/);
    }
  });
  it("give the digital grounds the black wire the first note speaks of", () => {
    for (const p of ECU_PINOUTS.filter((e) => e.brand === "Mega Speed"))
      for (const [, func, color] of p.pins) if (func.startsWith("Terra digital")) expect(color).toBe("Preto");
  });
});
