import { ShelterStore } from "../js/store.js";

class BridgeActions {
  static CALLERS = ["http://127.0.0.1:8090"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_shelter_state",
      description:
        "Read PawPlate remaining kg feed capacity, forbidden foods, accepted kinds and address. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ShelterStore.create().getState(),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
