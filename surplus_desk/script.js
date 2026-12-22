/**
 * AfterFeast Surplus Desk page logic.
 * Buttons and the assistant share App.page methods.
 */
import { Cascade } from "./js/cascade.js";
import { Partners } from "./js/partners.js";

export class App {
  static page = null;

  static boot() {
    App.page = new SurplusDesk();
    App.page.mount();
  }
}

class SurplusDesk {
  constructor() {
    this.version = 1;
    this.batch = [];
    this.plan = null;
    this.confirmed = null;
    this.impactTotals = {
      divertedKg: 0,
      landfillKg: 0,
      meals: 0,
      co2eKg: 0,
      confirmations: 0,
    };
    this.nextId = 1;
  }

  mount() {
    this.bindForm();
    this.render();
  }

  bindForm() {
    const form = document.querySelector("#surplus-form");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const result = this.addSurplusLine({
        name: String(data.get("name") || "").trim(),
        kind: String(data.get("kind") || "cooked"),
        quantityKg: Number(data.get("quantityKg")),
        cookedAtIso: String(data.get("cookedAt") || ""),
        tags: String(data.get("tags") || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        spoiled: data.get("spoiled") === "on",
      });
      if (!result.ok) {
        this.setFormMessage(result.reason);
        return;
      }
      form.reset();
      this.setDefaultCookedAt();
      this.setFormMessage("Added to tonight's surplus batch.");
    });
    document.querySelector("#btn-clear-batch")?.addEventListener("click", () => {
      this.clearBatch();
    });
    document.querySelector("#btn-plan-local")?.addEventListener("click", () => {
      // Local preview with demo capacities (agent will fetch live partner caps).
      this.planCascade({ peopleKg: 40, animalsKg: 20, biogasKg: 200 });
    });
    document.querySelector("#btn-confirm-cascade")?.addEventListener("click", async () => {
      const preview = this.previewConfirm();
      if (!preview.ok) {
        this.setFormMessage(preview.reason);
        return;
      }
      const ok = window.confirm(
        `Confirm this demo cascade?\nPeople ${preview.plan.totals.peopleKg} kg · Animals ${preview.plan.totals.animalsKg} kg · Biogas ${preview.plan.totals.biogasKg} kg · Landfill ${preview.plan.totals.landfillKg} kg`,
      );
      if (!ok) return;
      const result = this.confirmCascade({ expectedVersion: this.version });
      this.setFormMessage(result.ok ? `Confirmed ${result.confirmationId}.` : result.reason);
    });
    this.setDefaultCookedAt();
  }

  setDefaultCookedAt() {
    const input = document.querySelector("#cookedAt");
    if (!input) return;
    const d = new Date(Date.now() - 60 * 60 * 1000);
    input.value = toLocalInputValue(d);
  }

  setFormMessage(text) {
    const el = document.querySelector("#form-message");
    if (el) el.textContent = text || "";
  }

  getState() {
    return {
      brand: "AfterFeast Surplus Desk",
      version: this.version,
      rules: Cascade.ruleCard(),
      batch: this.batch.map((row) => ({ ...row })),
      plan: this.plan,
      confirmed: this.confirmed,
      impactTotals: { ...this.impactTotals },
      pageFacts: this.pageFacts(),
      today: new Date().toISOString(),
    };
  }

  pageFacts() {
    return {
      town: "Marrow Point (fictional demo)",
      address: "12 Lantern Lane, Marrow Point",
      phone: "+1-555-0140",
      hours: "Event desks 4pm–midnight",
      partners: Object.values(Partners).map((p) => ({
        label: p.label,
        role: p.role,
        url: p.origin + "/",
        networkUrl: p.networkUrl,
      })),
      cannotDo: [
        "Real emergency dispatch",
        "Paid logistics",
        "Legal food-safety certification",
        "Live GPS tracking of drivers",
      ],
      differenceFromSecondHelping:
        "AfterFeast routes each batch down people → animals → biogas → landfill with code-enforced cutoffs, not people-only redistribution.",
    };
  }

  addSurplusLine(input) {
    const name = String(input.name || "").trim();
    const quantityKg = Number(input.quantityKg);
    if (!name) return { ok: false, reason: "Name the dish or item.", field: "name" };
    if (!(quantityKg > 0) || quantityKg > 500) {
      return { ok: false, reason: "Quantity must be between 0.1 and 500 kg.", field: "quantityKg" };
    }
    const cookedAtIso = input.cookedAtIso
      ? new Date(input.cookedAtIso).toISOString()
      : null;
    if (!cookedAtIso || Number.isNaN(Date.parse(cookedAtIso))) {
      return { ok: false, reason: "Provide when it was cooked.", field: "cookedAtIso" };
    }
    const kind = ["cooked", "raw", "packaging", "non_organic"].includes(input.kind)
      ? input.kind
      : "cooked";
    const row = {
      id: `s${this.nextId++}`,
      name,
      kind,
      quantityKg: Math.round(quantityKg * 10) / 10,
      cookedAtIso,
      tags: Array.isArray(input.tags) ? input.tags.slice(0, 12) : [],
      spoiled: Boolean(input.spoiled),
    };
    this.batch.push(row);
    this.plan = null;
    this.confirmed = null;
    this.version += 1;
    this.render();
    return { ok: true, item: row, version: this.version };
  }

  setSurplusBatch(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return { ok: false, reason: "Provide at least one surplus line." };
    }
    const next = [];
    for (const raw of items) {
      const added = this._validateLine(raw);
      if (!added.ok) return added;
      next.push(added.item);
    }
    this.batch = next;
    this.plan = null;
    this.confirmed = null;
    this.version += 1;
    this.render();
    return { ok: true, batch: this.batch.slice(), version: this.version };
  }

  _validateLine(input) {
    const name = String(input.name || "").trim();
    const quantityKg = Number(input.quantityKg);
    if (!name) return { ok: false, reason: "Each line needs a name." };
    if (!(quantityKg > 0) || quantityKg > 500) {
      return { ok: false, reason: `Bad quantity for ${name}.` };
    }
    const cookedAtIso = input.cookedAtIso
      ? new Date(input.cookedAtIso).toISOString()
      : null;
    if (!cookedAtIso || Number.isNaN(Date.parse(cookedAtIso))) {
      return { ok: false, reason: `Missing cooked-at for ${name}.` };
    }
    const kind = ["cooked", "raw", "packaging", "non_organic"].includes(input.kind)
      ? input.kind
      : "cooked";
    return {
      ok: true,
      item: {
        id: String(input.id || `s${this.nextId++}`),
        name,
        kind,
        quantityKg: Math.round(quantityKg * 10) / 10,
        cookedAtIso,
        tags: Array.isArray(input.tags) ? input.tags.slice(0, 12) : [],
        spoiled: Boolean(input.spoiled),
      },
    };
  }

  clearBatch() {
    this.batch = [];
    this.plan = null;
    this.confirmed = null;
    this.version += 1;
    this.render();
    return { ok: true, version: this.version };
  }

  planCascade(caps) {
    if (this.batch.length === 0) {
      return { ok: false, reason: "Add surplus food before planning." };
    }
    const peopleKg = Number(caps?.peopleKg);
    const animalsKg = Number(caps?.animalsKg);
    const biogasKg = Number(caps?.biogasKg);
    if ([peopleKg, animalsKg, biogasKg].some((n) => !(n >= 0))) {
      return {
        ok: false,
        reason: "Capacities need peopleKg, animalsKg and biogasKg as non-negative numbers.",
      };
    }
    this.plan = Cascade.planBatch(this.batch, { peopleKg, animalsKg, biogasKg });
    this.plan.capacitiesUsed = { peopleKg, animalsKg, biogasKg };
    this.plan.plannedAt = new Date().toISOString();
    this.confirmed = null;
    this.version += 1;
    this.render();
    return { ok: true, plan: this.plan, version: this.version };
  }

  previewConfirm() {
    if (!this.plan) {
      return { ok: false, reason: "Plan a cascade first." };
    }
    if (this.confirmed) {
      return { ok: false, reason: "This plan was already confirmed in this tab." };
    }
    return { ok: true, plan: this.plan, version: this.version };
  }

  confirmCascade({ expectedVersion }) {
    const preview = this.previewConfirm();
    if (!preview.ok) return preview;
    if (expectedVersion !== undefined && Number(expectedVersion) !== this.version) {
      return {
        ok: false,
        reason: "The batch changed. Read state and plan again before confirming.",
      };
    }
    const id = `AF-${Date.now().toString(36).toUpperCase()}`;
    this.confirmed = {
      confirmationId: id,
      at: new Date().toISOString(),
      totals: { ...this.plan.totals },
      impact: { ...this.plan.impact },
    };
    this.impactTotals.divertedKg = round1(
      this.impactTotals.divertedKg + this.plan.impact.divertedKg,
    );
    this.impactTotals.landfillKg = round1(
      this.impactTotals.landfillKg + this.plan.impact.landfillKg,
    );
    this.impactTotals.meals += this.plan.impact.estimatedMeals;
    this.impactTotals.co2eKg = round1(
      this.impactTotals.co2eKg + this.plan.impact.estimatedCo2eAvoidedKg,
    );
    this.impactTotals.confirmations += 1;
    this.version += 1;
    this.render();
    return {
      ok: true,
      confirmationId: id,
      totals: this.confirmed.totals,
      impact: this.confirmed.impact,
      note: "Demo confirmation only. No food was moved and no partner was charged.",
      version: this.version,
    };
  }

  render() {
    const batchEl = document.querySelector("#batch-list");
    if (batchEl) {
      if (this.batch.length === 0) {
        batchEl.innerHTML = "<p class=\"muted\">No surplus logged yet.</p>";
      } else {
        batchEl.innerHTML = `<ul>${this.batch
          .map(
            (row) =>
              `<li><strong>${escapeHtml(row.name)}</strong> · ${row.quantityKg} kg · ${escapeHtml(row.kind)}${row.spoiled ? " · spoiled" : ""}</li>`,
          )
          .join("")}</ul>`;
      }
    }

    const planEl = document.querySelector("#plan-panel");
    if (planEl) {
      if (!this.plan) {
        planEl.innerHTML = "<p class=\"muted\">Plan a cascade to see people → animals → biogas → landfill.</p>";
      } else {
        const t = this.plan.totals;
        planEl.innerHTML = `
          <div class="cascade-bars" aria-label="Cascade allocation">
            ${bar("People", t.peopleKg, "#2f6f4e")}
            ${bar("Animals", t.animalsKg, "#8a5a2b")}
            ${bar("Biogas", t.biogasKg, "#3d5a80")}
            ${bar("Landfill", t.landfillKg, "#6b7280")}
          </div>
          <p><strong>${this.plan.impact.estimatedMeals}</strong> estimated meals ·
          <strong>${this.plan.impact.divertedKg}</strong> kg diverted ·
          ~<strong>${this.plan.impact.estimatedCo2eAvoidedKg}</strong> kg CO₂e (demo factor)</p>`;
      }
    }

    const impactEl = document.querySelector("#impact-totals");
    if (impactEl) {
      impactEl.textContent =
        `Session: ${this.impactTotals.divertedKg} kg diverted · ${this.impactTotals.meals} meals · ~${this.impactTotals.co2eKg} kg CO₂e · ${this.impactTotals.confirmations} confirmations`;
    }

    const confEl = document.querySelector("#confirm-status");
    if (confEl) {
      confEl.textContent = this.confirmed
        ? `Last confirmation ${this.confirmed.confirmationId}`
        : "Not confirmed yet.";
    }
  }
}

function bar(label, kg, color) {
  const width = Math.min(100, kg * 2);
  return `<div class="bar-row"><span>${label}</span><div class="bar"><i style="width:${width}%;background:${color}"></i></div><em>${kg} kg</em></div>`;
}

function round1(n) {
  return Math.round(Number(n) * 10) / 10;
}

function toLocalInputValue(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

if (typeof document !== "undefined") {
  App.boot();
}
