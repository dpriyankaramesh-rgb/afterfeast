/**
 * PawPlate Animal Shelter demo store (animals tier).
 */
export class ShelterStore {
  static MAX_KG = 20;
  static FORBIDDEN = [
    "chocolate",
    "cocoa",
    "onion",
    "garlic",
    "grape",
    "raisin",
    "avocado",
    "xylitol",
    "alcohol",
  ];

  constructor() {
    this.version = 1;
    this.remainingKg = ShelterStore.MAX_KG;
    this.reservations = [];
    this.nextId = 1;
  }

  static create() {
    return new ShelterStore();
  }

  getState() {
    return {
      brand: "PawPlate Animal Shelter",
      role: "animals",
      version: this.version,
      remainingKg: this.remainingKg,
      dailyCapKg: ShelterStore.MAX_KG,
      accepts: ["cooked", "raw"],
      forbidden: ShelterStore.FORBIDDEN.slice(),
      address: "8 Meadow Road, Marrow Point",
      phone: "+1-555-0177",
      note: "Demo capacity. AfterFeast code also blocks forbidden tags before offering food here.",
      reservations: this.reservations.map((r) => ({
        id: r.id,
        kg: r.kg,
        foodLabel: r.foodLabel,
        at: r.at,
      })),
    };
  }

  previewReserve({ kg, foodLabel }) {
    const amount = Number(kg);
    const label = String(foodLabel || "").toLowerCase();
    if (!(amount > 0) || amount > 100) {
      return { ok: false, reason: "kg must be between 0.1 and 100." };
    }
    const hit = ShelterStore.FORBIDDEN.find((f) => label.includes(f));
    if (hit) {
      return { ok: false, reason: `Refused: contains "${hit}".` };
    }
    if (amount > this.remainingKg) {
      return {
        ok: false,
        reason: `Only ${this.remainingKg} kg feed capacity left tonight.`,
      };
    }
    return {
      ok: true,
      kg: Math.round(amount * 10) / 10,
      foodLabel: String(foodLabel || "animal-safe surplus").slice(0, 80),
      remainingAfter: Math.round((this.remainingKg - amount) * 10) / 10,
      version: this.version,
    };
  }

  reserve({ kg, foodLabel, expectedVersion }) {
    const preview = this.previewReserve({ kg, foodLabel });
    if (!preview.ok) return preview;
    if (expectedVersion !== undefined && Number(expectedVersion) !== this.version) {
      return { ok: false, reason: "Capacity changed. Read state and try again." };
    }
    const id = `PP-${this.nextId++}`;
    this.remainingKg = preview.remainingAfter;
    this.reservations.push({
      id,
      kg: preview.kg,
      foodLabel: preview.foodLabel,
      at: new Date().toISOString(),
    });
    this.version += 1;
    return {
      ok: true,
      reservationId: id,
      kg: preview.kg,
      foodLabel: preview.foodLabel,
      remainingKg: this.remainingKg,
      note: "Demo reservation only. No animals were fed from this call.",
      version: this.version,
    };
  }
}
