/**
 * Local demo partner origins and network URLs for AfterFeast.
 * Replace with https URLs before public hosting.
 */
export const Partners = {
  mealshare: {
    label: "MealShare Community Kitchen",
    origin: "http://localhost:8091",
    networkUrl: "http://localhost:8091/mealshare_kitchen",
    role: "people",
  },
  pawplate: {
    label: "PawPlate Animal Shelter",
    origin: "http://[::1]:8092",
    networkUrl: "http://[::1]:8092/pawplate_shelter",
    role: "animals",
  },
  bioflare: {
    label: "BioFlare Digester",
    origin: "http://127.0.0.1:8093",
    networkUrl: "http://127.0.0.1:8093/bioflare_plant",
    role: "biogas",
  },
};
