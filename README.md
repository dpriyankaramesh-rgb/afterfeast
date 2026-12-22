# AfterFeast

**Cooked surplus finds its next table — people, then animals, then biogas — not the landfill.**

Open Agentic Web Challenge demo: four independent agentic websites coordinate a food-waste **priority cascade**. Code decides where each kilogram may go; the model only explains.

> Demo only. No real food is moved. Not food-safety or legal advice.

## Name options (product)

| Name | Why |
| --- | --- |
| **AfterFeast** (chosen) | Catchy; fits wedding/event surplus |
| PlateCascade | Emphasizes the priority ladder |
| AnnaLadder | Sanskrit *anna* (food) + cascade |
| FeastForward | Forward surplus instead of trash |

## Sites

| Site | Role | Local URL |
| --- | --- | --- |
| **AfterFeast Surplus Desk** | Coordinator: log surplus, ask partners, plan cascade, confirm | http://127.0.0.1:8090/ |
| **MealShare** | People tier — meal capacity | http://localhost:8091/ |
| **PawPlate** | Animals tier — feed capacity + forbidden foods | http://[::1]:8092/ |
| **BioFlare** | Biogas tier — digester headroom | http://127.0.0.1:8093/ |

## Cascade rules (enforced in code)

1. **People** — cooked, not spoiled, within **4 hours** of cooking  
2. **Animals** — not spoiled, within **12 hours**, and not on the forbidden list (chocolate, onion, garlic, grape, …)  
3. **Biogas** — remaining organic material (including spoiled)  
4. **Landfill** — packaging / non-organic only in this demo  

How this differs from **Second Helping**: that project redistributes to people/shelters. AfterFeast routes **every** batch down the full waste hierarchy with deterministic cutoffs.

## Run locally (Node 22+)

From the repository root, four terminals:

```shell
node skills/agentify-website/scripts/serve_site.mjs examples/afterfeast/surplus_desk --port 8090 --open-as 127.0.0.1
node skills/agentify-website/scripts/serve_site.mjs examples/afterfeast/mealshare --port 8091 --open-as localhost
node skills/agentify-website/scripts/serve_site.mjs examples/afterfeast/pawplate --host ::1 --port 8092
node skills/agentify-website/scripts/serve_site.mjs examples/afterfeast/bioflare --host 127.0.0.1 --port 8093
```

Open the Surplus Desk, add surplus (or ask the assistant), expand **AI model settings**, add an Otari/OpenRouter key, then try:

> We have 15 kg vegetable biryani cooked an hour ago, 5 kg chocolate cake, and 8 kg spoiled curry. Ask MealShare, PawPlate and BioFlare what they can take, then plan and confirm the cascade.

Expect consent cards for each partner. Biryani prefers people; chocolate is fine for people but blocked for animals; spoiled curry skips people/animals and goes to biogas.

## Rebuild networks

```shell
node skills/agentify-website/scripts/build_network.mjs examples/afterfeast/surplus_desk/afterfeast_desk.hocon --manifest examples/afterfeast/surplus_desk/agent-manifest.json
node skills/agentify-website/scripts/build_network.mjs examples/afterfeast/mealshare/mealshare_kitchen.hocon --manifest examples/afterfeast/mealshare/agent-manifest.json
node skills/agentify-website/scripts/build_network.mjs examples/afterfeast/pawplate/pawplate_shelter.hocon --manifest examples/afterfeast/pawplate/agent-manifest.json
node skills/agentify-website/scripts/build_network.mjs examples/afterfeast/bioflare/bioflare_plant.hocon --manifest examples/afterfeast/bioflare/agent-manifest.json
```

## Partner checks

```shell
node skills/agentify-website/scripts/check_partner.mjs http://localhost:8091/mealshare_kitchen --origin http://127.0.0.1:8090
node skills/agentify-website/scripts/check_partner.mjs http://[::1]:8092/pawplate_shelter --origin http://127.0.0.1:8090
node skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8093/bioflare_plant --origin http://127.0.0.1:8090
```

## Hackathon checklist

- [ ] Host all four sites on HTTPS with CORS on public agent files  
- [ ] Replace local partner URLs in HOCON `tools` / `link_labels` and `allowed_peers` with https origins; rebuild  
- [ ] Run `node conformance/check_site.mjs https://your-afterfeast/` until PASS  
- [ ] Record &lt;2 min YouTube demo (you narrate): cascade table + consent cards  
- [ ] Optional PR to `docs/agentic_websites.md`  
- [ ] Submit on DevPost before **11 Jan 2027 16:00 UTC**

## Demo script (under 2 minutes)

1. Open AfterFeast — show the people→animals→biogas ladder.  
2. Log biryani + chocolate cake (or ask the assistant).  
3. Ask partners for capacity — show three consent cards.  
4. Show cascade: people get biryani; cake → biogas; landfill 0.  
5. Confirm demo cascade — impact panel (meals, kg diverted, CO₂e demo factor).  
6. One line: “Code decides; agents only coordinate and explain.”
