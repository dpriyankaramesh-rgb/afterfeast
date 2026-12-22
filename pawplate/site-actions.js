import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.reserveAction());
  }

  static readStateAction() {
    return {
      name: "get_shelter_state",
      description:
        "Read PawPlate remaining kg feed capacity, forbidden foods, accepted kinds, address and demo reservations. Call before answering about capacity or safety.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static reserveAction() {
    return {
      name: "reserve_feed",
      description:
        "Reserve kg of animal-safe surplus. Call website_get_shelter_state first and pass expectedVersion. The browser asks the visitor to confirm. Returns a reservation id, or ok false. Demo only.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["kg", "foodLabel", "expectedVersion"],
        properties: {
          kg: { type: "number", minimum: 0.1, maximum: 100 },
          foodLabel: { type: "string", minLength: 1, maxLength: 80 },
          expectedVersion: { type: "integer" },
        },
      },
      execute: (args) => App.page.reserve(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
