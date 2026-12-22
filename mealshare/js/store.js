/**
 * MealShare Community Kitchen demo store (people tier).
 */
export class KitchenStore {
  static MAX_KG = 40;

  constructor() {
    this.version = 1;
    this.remainingKg = KitchenStore.MAX_KG;
    this.reservations = [];
    this.nextId = 1;
  }

  static create() {
    return new KitchenStore();
  }

  getState() {
    return {
      brand: "MealShare Community Kitchen",
      role: "people",
      version: this.version,
      remainingKg: this.remainingKg,
      dailyCapKg: KitchenStore.MAX_KG,
      accepts: ["cooked"],
      pickupWindows: ["18:00–19:30", "20:00–21:30"],
      address: "3 Harbor Walk, Marrow Point",
      phone: "+1-555-0161",
      note: "Demo capacity only. Cooked food must clear AfterFeast people cutoff.",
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
    if (!(amount > 0) || amount > 100) {
      return { ok: false, reason: "kg must be between 0.1 and 100." };
    }
    if (amount > this.remainingKg) {
      return {
        ok: false,
        reason: `Only ${this.remainingKg} kg capacity left tonight.`,
      };
    }
    return {
      ok: true,
      kg: Math.round(amount * 10) / 10,
      foodLabel: String(foodLabel || "cooked surplus").slice(0, 80),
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
    const id = `MS-${this.nextId++}`;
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
      note: "Demo reservation only. No food was collected.",
      version: this.version,
    };
  }
}
