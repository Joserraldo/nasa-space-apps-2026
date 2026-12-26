export const CREDITS = [
  {
    sources: [{ title: "Space Adventure", author: "LowPolyBoy", url: "https://sketchfab.com/3d-models/space-adventure-2c1541b4d8084bef95417bca7702eb7b" }],
    license: "CC BY 4.0",
    details: [
      "Used for the explorer, the girl you play as.",
      "Her face and boots come from this model.",
      "Changed: skeleton, neck, eyes, curls, hands and clothes.",
    ],
  },
  {
    sources: [
      { title: "Human Base Meshes", author: "Blender Studio", url: "https://www.blender.org/download/demo-files/" },
      { title: "Rain Rig (CC BY 4.0)", author: "Blender Foundation", url: "https://studio.blender.org/characters/rain/" },
      { title: "MakeHuman", author: "MakeHuman team", url: "https://static.makehumancommunity.org/" },
    ],
    license: "CC0",
    details: ["Used for her hands and to fit her clothes."],
  },
  {
    sources: [
      { title: "The 100STYLE Dataset", author: "Ian Mason", url: "https://www.ianxmason.com/100style/" },
      { title: "CMU Graphics Lab Motion Capture Database", author: "Carnegie Mellon University", url: "http://mocap.cs.cmu.edu" },
    ],
    license: "CC BY 4.0 (100STYLE); free to use (CMU)",
    details: ["Steps of real people: how the explorer walks, runs and climbs.", "Changed: averaged and fitted to her skeleton."],
  },
  {
    sources: [{ title: "Ultimate Modular Women Pack", author: "Quaternius", url: "https://poly.pizza/bundle/Ultimate-Modular-Women-Pack-aCBDXDdTNN" }],
    license: "CC-BY",
    details: [
      "Via Poly Pizza. Used for Tess, Nia and Vera.",
      "Sci Fi Character body, legs and feet, skeleton and motion clips.",
      "Heads from Sci Fi Character, Suit and Soldier.",
      "Meshes unmodified; palette recoloring and whole-part swaps.",
      "The pistol and combat clips were removed.",
    ],
  },
  {
    sources: [{ title: "Ultimate Modular Men Pack", author: "Quaternius", url: "https://poly.pizza/bundle/Ultimate-Modular-Men-Pack-ZiH8muWqwQ" }],
    license: "CC0",
    details: [
      "Via Poly Pizza. Used for Teo.",
      "Astronaut body, legs and feet with the Business Man head.",
      "Meshes unmodified; palette recoloring and whole-part swaps.",
      "The pistol and combat clips were removed.",
    ],
  },
  {
    sources: [
      { title: "Rigged Low Poly Astronaut", author: "MrLentereng", url: "https://mrlentereng.itch.io/rigged-low-poly-astronaut" },
      { title: "Astronaut low poly", author: "ThunderWare Games", url: "https://mariusmopar.itch.io/astronaut-low-poly" },
    ],
    license: "CC0 1.0",
    details: [
      "The rigged model is based on Astronaut low poly.",
      "Used for CH-06, the EVA astronaut. Mesh unmodified.",
      "The project palette replaces the missing texture.",
    ],
  },
  {
    sources: [
      { title: "Mars Trek", author: "NASA/JPL", url: "https://trek.nasa.gov/mars/" },
      { title: "RadLab · MSL/RAD", author: "NASA", url: "https://visualization.osdr.nasa.gov/radlab/api/?instrument_id=MSL-RAD-Surface&timestamp%3E=2024-05-20&timestamp%3C2024-05-21&absorbed_dose_rate%3E0&format=json" },
    ],
    license: "",
    details: ["Jezero maps and radiation readings for Chapter 2."],
  },
] as const;
