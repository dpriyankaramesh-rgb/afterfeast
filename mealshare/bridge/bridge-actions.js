import { KitchenStore } from "../js/store.js";

/**
 * Shares kitchen capacity with AfterFeast. Reserves stay on this site's own page
 * (or a future write-window); the coordinator plans from live reads.
 */
class BridgeActions {
  static CALLERS = ["http://127.0.0.1:8090"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_kitchen_state",
      description:
        "Read MealShare remaining kg capacity, daily cap, accepted kinds, pickup windows and address. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => KitchenStore.create().getState(),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
