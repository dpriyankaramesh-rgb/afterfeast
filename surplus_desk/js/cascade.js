/**
 * Deterministic food-waste priority cascade for AfterFeast.
 * Code decides eligibility; the model only explains results.
 *
 * Priority order (never skip a higher tier when food still qualifies):
 * 1. People (community kitchen)
 * 2. Animals (shelter feed)
 * 3. Biogas / compost
 * 4. Landfill (non-organic only in this demo)
 *
 * Demo safety limits are labelled as such; not legal advice.
 */
export class Cascade {
  /** Hours after cooking when cooked food may still go to people. */
  static PEOPLE_COOKED_HOURS = 4;

  /** Hours after cooking when food may still go to animals. */
  static ANIMALS_COOKED_HOURS = 12;

  /**
   * Ingredients / tags that must never go to the animal shelter in this demo.
   * Cited pattern: common veterinary avoid lists (chocolate, onion family, grapes).
   */
  static ANIMAL_FORBIDDEN = [
    "chocolate",
    "cocoa",
    "onion",
    "garlic",
    "leek",
    "chive",
    "grape",
    "raisin",
    "avocado",
    "xylitol",
    "alcohol",
  ];

  /** Published demo factor: kg CO2e avoided per kg diverted from landfill (illustrative). */
  static KG_CO2E_PER_KG = 2.5;

  /**
   * Classify one surplus line for each destination.
   *
   * :param item: { id, name, kind, quantityKg, cookedAtIso, tags[], spoiled }
   * :param now: Date
   * :return: { peopleOk, animalsOk, biogasOk, landfillOnly, reasons }
   */
  static classify(item, now = new Date()) {
    const reasons = [];
    const tags = (item.tags || []).map((t) => String(t).toLowerCase());
    const name = String(item.name || "").toLowerCase();
    const kind = String(item.kind || "cooked");
    const qty = Number(item.quantityKg) || 0;
    const spoiled = Boolean(item.spoiled);

    if (qty <= 0) {
      return {
        peopleOk: false,
        animalsOk: false,
        biogasOk: false,
        landfillOnly: true,
        reasons: ["Quantity must be greater than zero."],
      };
    }

    if (kind === "packaging" || kind === "non_organic") {
      reasons.push("Non-organic or packaging: landfill only in this demo.");
      return {
        peopleOk: false,
        animalsOk: false,
        biogasOk: false,
        landfillOnly: true,
        reasons,
      };
    }

    const hours = Cascade.hoursSinceCooked(item.cookedAtIso, now);

    let peopleOk = !spoiled && kind === "cooked" && hours !== null && hours <= Cascade.PEOPLE_COOKED_HOURS;
    if (spoiled) reasons.push("Marked spoiled: not for people.");
    if (kind !== "cooked" && kind !== "packaging" && kind !== "non_organic") {
      // raw_veg, leftover_raw may skip people in this demo
      if (kind === "raw") {
        peopleOk = false;
        reasons.push("Raw items are not offered to people in this demo.");
      }
    }
    if (hours === null) {
      peopleOk = false;
      reasons.push("Missing cooked-at time: cannot clear people tier.");
    } else if (kind === "cooked" && hours > Cascade.PEOPLE_COOKED_HOURS) {
      peopleOk = false;
      reasons.push(`Cooked ${hours.toFixed(1)}h ago; people cutoff is ${Cascade.PEOPLE_COOKED_HOURS}h.`);
    }

    const forbiddenHit = Cascade.ANIMAL_FORBIDDEN.find(
      (f) => name.includes(f) || tags.some((t) => t.includes(f)),
    );
    let animalsOk =
      !spoiled &&
      !forbiddenHit &&
      (kind === "cooked" || kind === "raw") &&
      hours !== null &&
      hours <= Cascade.ANIMALS_COOKED_HOURS;
    if (forbiddenHit) {
      animalsOk = false;
      reasons.push(`Contains "${forbiddenHit}", which this demo blocks for animals.`);
    }
    if (hours !== null && hours > Cascade.ANIMALS_COOKED_HOURS) {
      animalsOk = false;
      reasons.push(`Past ${Cascade.ANIMALS_COOKED_HOURS}h animal cutoff.`);
    }

    const biogasOk = kind !== "packaging" && kind !== "non_organic";
    if (biogasOk) reasons.push("Organic material may go to biogas/compost.");

    return {
      peopleOk,
      animalsOk,
      biogasOk,
      landfillOnly: !biogasOk,
      reasons,
      hoursSinceCooked: hours,
    };
  }

  /**
   * Split quantityKg down the cascade given partner capacities (kg).
   *
   * :param item: surplus line
   * :param caps: { peopleKg, animalsKg, biogasKg }
   * :param now: Date
   */
  static allocate(item, caps, now = new Date()) {
    const cls = Cascade.classify(item, now);
    let left = Number(item.quantityKg) || 0;
    const toPeople = cls.peopleOk ? Math.min(left, Math.max(0, Number(caps.peopleKg) || 0)) : 0;
    left -= toPeople;
    const toAnimals = cls.animalsOk ? Math.min(left, Math.max(0, Number(caps.animalsKg) || 0)) : 0;
    left -= toAnimals;
    const toBiogas = cls.biogasOk ? Math.min(left, Math.max(0, Number(caps.biogasKg) || 0)) : 0;
    left -= toBiogas;
    const toLandfill = left;

    return {
      itemId: item.id,
      name: item.name,
      classification: cls,
      allocation: {
        peopleKg: round1(toPeople),
        animalsKg: round1(toAnimals),
        biogasKg: round1(toBiogas),
        landfillKg: round1(toLandfill),
      },
    };
  }

  /**
   * Plan a whole batch.
   */
  static planBatch(items, caps, now = new Date()) {
    const lines = (items || []).map((item) => Cascade.allocate(item, caps, now));
    const totals = {
      peopleKg: 0,
      animalsKg: 0,
      biogasKg: 0,
      landfillKg: 0,
      inputKg: 0,
    };
    for (const line of lines) {
      totals.peopleKg += line.allocation.peopleKg;
      totals.animalsKg += line.allocation.animalsKg;
      totals.biogasKg += line.allocation.biogasKg;
      totals.landfillKg += line.allocation.landfillKg;
      totals.inputKg += Number(line.allocation.peopleKg)
        + Number(line.allocation.animalsKg)
        + Number(line.allocation.biogasKg)
        + Number(line.allocation.landfillKg);
    }
    for (const k of Object.keys(totals)) totals[k] = round1(totals[k]);
    const diverted = round1(totals.peopleKg + totals.animalsKg + totals.biogasKg);
    return {
      lines,
      totals,
      impact: {
        divertedKg: diverted,
        landfillKg: totals.landfillKg,
        estimatedMeals: Math.floor(totals.peopleKg / 0.4),
        estimatedCo2eAvoidedKg: round1(diverted * Cascade.KG_CO2E_PER_KG),
        co2eFactorNote: `${Cascade.KG_CO2E_PER_KG} kg CO2e per kg diverted (demo factor; cite a published factor before claiming real impact).`,
        peopleCutoffHours: Cascade.PEOPLE_COOKED_HOURS,
        animalsCutoffHours: Cascade.ANIMALS_COOKED_HOURS,
        animalForbidden: Cascade.ANIMAL_FORBIDDEN.slice(),
      },
      rulesVersion: "afterfeast-cascade/1",
    };
  }

  static hoursSinceCooked(cookedAtIso, now = new Date()) {
    if (!cookedAtIso) return null;
    const t = Date.parse(cookedAtIso);
    if (Number.isNaN(t)) return null;
    return Math.max(0, (now.getTime() - t) / 3600000);
  }

  static ruleCard() {
    return {
      priority: ["people", "animals", "biogas", "landfill"],
      peopleCookedHours: Cascade.PEOPLE_COOKED_HOURS,
      animalsCookedHours: Cascade.ANIMALS_COOKED_HOURS,
      animalForbidden: Cascade.ANIMAL_FORBIDDEN.slice(),
      kgCo2ePerKgDiverted: Cascade.KG_CO2E_PER_KG,
      disclaimer:
        "Demo safety limits for a fictional town. Not legal advice. Real food redistribution needs local food-safety rules and human oversight.",
    };
  }
}

function round1(n) {
  return Math.round(Number(n) * 10) / 10;
}
