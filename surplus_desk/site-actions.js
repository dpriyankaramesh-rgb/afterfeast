// Registers AfterFeast Surplus Desk operations with the agent runtime.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.setBatchAction());
    actions.register(SiteActions.addLineAction());
    actions.register(SiteActions.clearBatchAction());
    actions.register(SiteActions.planCascadeAction());
    actions.register(SiteActions.confirmCascadeAction());
  }

  static readStateAction() {
    return {
      name: "get_desk_state",
      description:
        "Read the surplus batch, cascade rules, current plan, confirmation, session impact totals, partner links and what this site cannot do. Call before answering about surplus, rules or partners, and again each turn that needs fresh state.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static setBatchAction() {
    return {
      name: "set_surplus_batch",
      description:
        "Replace the whole surplus batch with the given lines. Each line needs name, kind (cooked|raw|packaging|non_organic), quantityKg, cookedAtIso (ISO time), optional tags and spoiled. Returns the new batch and version, or ok false with a reason. Does not confirm a cascade.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["items"],
        properties: {
          items: {
            type: "array",
            minItems: 1,
            maxItems: 20,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "kind", "quantityKg", "cookedAtIso"],
              properties: {
                id: { type: "string" },
                name: { type: "string", minLength: 1, maxLength: 80 },
                kind: { type: "string", enum: ["cooked", "raw", "packaging", "non_organic"] },
                quantityKg: { type: "number", minimum: 0.1, maximum: 500 },
                cookedAtIso: { type: "string", description: "ISO-8601 cooked-at time." },
                tags: { type: "array", items: { type: "string" }, maxItems: 12 },
                spoiled: { type: "boolean" },
              },
            },
          },
        },
      },
      execute: (args) => App.page.setSurplusBatch(args.items),
    };
  }

  static addLineAction() {
    return {
      name: "add_surplus_line",
      description:
        "Add one surplus line to the batch. Same fields as set_surplus_batch lines. Returns the item and version, or ok false.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "kind", "quantityKg", "cookedAtIso"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 80 },
          kind: { type: "string", enum: ["cooked", "raw", "packaging", "non_organic"] },
          quantityKg: { type: "number", minimum: 0.1, maximum: 500 },
          cookedAtIso: { type: "string" },
          tags: { type: "array", items: { type: "string" }, maxItems: 12 },
          spoiled: { type: "boolean" },
        },
      },
      execute: (args) => App.page.addSurplusLine(args),
    };
  }

  static clearBatchAction() {
    return {
      name: "clear_surplus_batch",
      description: "Clear the surplus batch and any unconfirmed plan. Call only when the visitor asks.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.clearBatch(),
    };
  }

  static planCascadeAction() {
    return {
      name: "plan_cascade",
      description:
        "Run the deterministic cascade on the current batch using partner capacities in kg (peopleKg, animalsKg, biogasKg). Prefer live capacities from partner assistants. Returns the plan with per-line allocation and impact estimates, or ok false. Does not move food.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["peopleKg", "animalsKg", "biogasKg"],
        properties: {
          peopleKg: { type: "number", minimum: 0, maximum: 5000 },
          animalsKg: { type: "number", minimum: 0, maximum: 5000 },
          biogasKg: { type: "number", minimum: 0, maximum: 20000 },
        },
      },
      execute: (args) => App.page.planCascade(args),
    };
  }

  static confirmCascadeAction() {
    return {
      name: "confirm_cascade",
      description:
        "Confirm the current cascade plan in this demo tab. Call website_get_desk_state first and pass expectedVersion. The browser asks the visitor to confirm. Returns a confirmation id and totals, or ok false. Demo only: nothing is dispatched.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["expectedVersion"],
        properties: {
          expectedVersion: {
            type: "integer",
            description: "version from website_get_desk_state.",
          },
        },
      },
      execute: (args) => App.page.confirmCascade(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
