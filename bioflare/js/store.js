/**
 * BioFlare Digester demo store (biogas / compost tier).
 */
export class DigesterStore {
  static MAX_KG = 200;

  constructor() {
    this.version = 1;
    this.remainingKg = DigesterStore.MAX_KG;
    this.dropoffs = [];
    this.nextId = 1;
  }

  static create() {
    return new DigesterStore();
  }

  getState() {
    return {
      brand: "BioFlare Digester",
      role: "biogas",
      version: this.version,
      remainingKg: this.remainingKg,
      dailyCapKg: DigesterStore.MAX_KG,
      accepts: ["cooked", "raw", "spoiled_organic"],
      refuses: ["packaging", "non_organic", "plastic"],
      address: "22 Tide Industrial Spur, Marrow Point",
      phone: "+1-555-0190",
      note: "Demo digester headroom. Accepts spoiled organic food AfterFeast cannot send to people or animals.",
      dropoffs: this.dropoffs.map((r) => ({
        id: r.id,
        kg: r.kg,
        foodLabel: r.foodLabel,
        at: r.at,
      })),
    };
  }

  previewBook({ kg, foodLabel }) {
    const amount = Number(kg);
    if (!(amount > 0) || amount > 500) {
      return { ok: false, reason: "kg must be between 0.1 and 500." };
    }
    if (amount > this.remainingKg) {
      return {
        ok: false,
        reason: `Only ${this.remainingKg} kg digester headroom left today.`,
      };
    }
    return {
      ok: true,
      kg: Math.round(amount * 10) / 10,
      foodLabel: String(foodLabel || "organic surplus").slice(0, 80),
      remainingAfter: Math.round((this.remainingKg - amount) * 10) / 10,
      version: this.version,
    };
  }

  book({ kg, foodLabel, expectedVersion }) {
    const preview = this.previewBook({ kg, foodLabel });
    if (!preview.ok) return preview;
    if (expectedVersion !== undefined && Number(expectedVersion) !== this.version) {
      return { ok: false, reason: "Capacity changed. Read state and try again." };
    }
    const id = `BF-${this.nextId++}`;
    this.remainingKg = preview.remainingAfter;
    this.dropoffs.push({
      id,
      kg: preview.kg,
      foodLabel: preview.foodLabel,
      at: new Date().toISOString(),
    });
    this.version += 1;
    return {
      ok: true,
      dropoffId: id,
      kg: preview.kg,
      foodLabel: preview.foodLabel,
      remainingKg: this.remainingKg,
      note: "Demo drop-off booking only. No waste was hauled.",
      version: this.version,
    };
  }
}
