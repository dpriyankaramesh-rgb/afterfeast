import { KitchenStore } from "./js/store.js";

export class App {
  static page = null;

  static boot() {
    App.page = new MealSharePage();
    App.page.mount();
  }
}

class MealSharePage {
  constructor() {
    this.store = KitchenStore.create();
  }

  mount() {
    this.render();
    document.querySelector("#btn-reserve")?.addEventListener("click", () => {
      const kg = Number(document.querySelector("#kg")?.value);
      const foodLabel = String(document.querySelector("#foodLabel")?.value || "");
      const preview = this.store.previewReserve({ kg, foodLabel });
      if (!preview.ok) {
        this.setMsg(preview.reason);
        return;
      }
      if (!window.confirm(`Reserve ${preview.kg} kg for people meals? Demo only.`)) return;
      const result = this.store.reserve({
        kg: preview.kg,
        foodLabel: preview.foodLabel,
        expectedVersion: this.store.version,
      });
      this.setMsg(result.ok ? `Reserved ${result.reservationId}` : result.reason);
      this.render();
    });
  }

  setMsg(t) {
    const el = document.querySelector("#msg");
    if (el) el.textContent = t || "";
  }

  getState() {
    return this.store.getState();
  }

  previewReserve(args) {
    return this.store.previewReserve(args);
  }

  reserve(args) {
    const result = this.store.reserve(args);
    this.render();
    return result;
  }

  render() {
    const s = this.store.getState();
    const el = document.querySelector("#capacity");
    if (el) {
      el.textContent = `${s.remainingKg} kg of ${s.dailyCapKg} kg left · pickups ${s.pickupWindows.join(", ")}`;
    }
    const list = document.querySelector("#reservations");
    if (list) {
      list.innerHTML = s.reservations.length
        ? `<ul>${s.reservations.map((r) => `<li>${r.id}: ${r.kg} kg (${r.foodLabel})</li>`).join("")}</ul>`
        : "<p class=\"muted\">No reservations in this tab yet.</p>";
    }
  }
}

if (typeof document !== "undefined") {
  App.boot();
}
