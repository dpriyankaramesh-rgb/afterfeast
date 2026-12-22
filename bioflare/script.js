import { DigesterStore } from "./js/store.js";

export class App {
  static page = null;

  static boot() {
    App.page = new BioFlarePage();
    App.page.mount();
  }
}

class BioFlarePage {
  constructor() {
    this.store = DigesterStore.create();
  }

  mount() {
    this.render();
    document.querySelector("#btn-book")?.addEventListener("click", () => {
      const kg = Number(document.querySelector("#kg")?.value);
      const foodLabel = String(document.querySelector("#foodLabel")?.value || "");
      const preview = this.store.previewBook({ kg, foodLabel });
      if (!preview.ok) {
        this.setMsg(preview.reason);
        return;
      }
      if (!window.confirm(`Book ${preview.kg} kg digester drop-off? Demo only.`)) return;
      const result = this.store.book({
        kg: preview.kg,
        foodLabel: preview.foodLabel,
        expectedVersion: this.store.version,
      });
      this.setMsg(result.ok ? `Booked ${result.dropoffId}` : result.reason);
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

  previewBook(args) {
    return this.store.previewBook(args);
  }

  book(args) {
    const result = this.store.book(args);
    this.render();
    return result;
  }

  render() {
    const s = this.store.getState();
    const el = document.querySelector("#capacity");
    if (el) {
      el.textContent = `${s.remainingKg} kg of ${s.dailyCapKg} kg digester headroom · refuses ${s.refuses.join(", ")}`;
    }
    const list = document.querySelector("#dropoffs");
    if (list) {
      list.innerHTML = s.dropoffs.length
        ? `<ul>${s.dropoffs.map((r) => `<li>${r.id}: ${r.kg} kg (${r.foodLabel})</li>`).join("")}</ul>`
        : "<p class=\"muted\">No drop-offs in this tab yet.</p>";
    }
  }
}

if (typeof document !== "undefined") {
  App.boot();
}
