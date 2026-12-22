import { DigesterStore } from "../js/store.js";

class BridgeActions {
  static CALLERS = ["http://127.0.0.1:8090"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_plant_state",
      description:
        "Read BioFlare digester remaining kg headroom, accepted and refused kinds and address. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => DigesterStore.create().getState(),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
