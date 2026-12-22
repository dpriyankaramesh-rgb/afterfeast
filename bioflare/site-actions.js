import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.bookAction());
  }

  static readStateAction() {
    return {
      name: "get_plant_state",
      description:
        "Read BioFlare digester remaining kg headroom, accepted and refused kinds, address and demo drop-offs. Call before answering about capacity.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static bookAction() {
    return {
      name: "book_dropoff",
      description:
        "Book kg of organic surplus for the digester. Call website_get_plant_state first and pass expectedVersion. The browser asks the visitor to confirm. Returns a drop-off id, or ok false. Demo only.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["kg", "foodLabel", "expectedVersion"],
        properties: {
          kg: { type: "number", minimum: 0.1, maximum: 500 },
          foodLabel: { type: "string", minLength: 1, maxLength: 80 },
          expectedVersion: { type: "integer" },
        },
      },
      execute: (args) => App.page.book(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
