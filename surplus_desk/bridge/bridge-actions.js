// Shared reads for partners that call AfterFeast. No writes shared.
import { Cascade } from "../js/cascade.js";
import { Partners } from "../js/partners.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  static CALLERS = [
    "http://localhost:8091",
    "http://[::1]:8092",
    "http://127.0.0.1:8093",
  ];

  static EVERY_SITE = ["*"];

  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_desk_state",
      description:
        "Read AfterFeast cascade rules, partner roles and page facts. Changes nothing. Does not include a visitor's private batch from another tab.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      rules: Cascade.ruleCard(),
      partners: Object.values(Partners),
      pageFacts: {
        brand: "AfterFeast Surplus Desk",
        town: page.querySelector(".banner")?.textContent.trim() || "",
        difference:
          "Routes surplus down people → animals → biogas → landfill with code-enforced cutoffs.",
      },
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
