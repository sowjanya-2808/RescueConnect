export const DEFAULT_EMERGENCY_CONTACTS = [
  {
    id: "helpline-112",
    service: "National Emergency Helpline",
    number: "112",
    category: "Unified Dispatch",
    notes: "24/7 Police, Fire, and Emergency Medical dispatch.",
  },
  {
    id: "ambulance-108",
    service: "Emergency Ambulance Service",
    number: "108",
    category: "Medical",
    notes: "Free emergency medical transport and trauma paramedics.",
  },
  {
    id: "fire-101",
    service: "Fire & Rescue Control",
    number: "101",
    category: "Fire & Rescue",
    notes: "Fire brigade, building collapse, and extrication teams.",
  },
  {
    id: "ndma-1078",
    service: "National Disaster Management Helpline",
    number: "1078",
    category: "Disaster Relief",
    notes: "Flood, cyclone, earthquake, and NDRF coordination desk.",
  },
  {
    id: "blood-104",
    service: "Blood Bank & Medical Advice",
    number: "104",
    category: "Blood & Health",
    notes: "Blood availability verification and emergency health helpline.",
  },
  {
    id: "women-child-1091",
    service: "Women & Child Distress Helpline",
    number: "1091",
    category: "Safety",
    notes: "Immediate assistance for vulnerable individuals in shelters.",
  },
];

export const DEFAULT_SAFETY_GUIDES = [
  {
    id: "guide-flood",
    hazard: "Flood",
    title: "Flash Flood & Waterlogging Survival",
    steps: [
      "Move immediately to higher ground or upper floors; avoid basements.",
      "Do not walk, swim, or drive through moving floodwater (15 cm can knock you down).",
      "Switch off main electricity and gas valves before evacuating.",
      "Boil or chlorinate water before drinking; keep emergency kit sealed in waterproof bags.",
    ],
  },
  {
    id: "guide-earthquake",
    hazard: "Earthquake",
    title: "Earthquake Drop, Cover & Hold On",
    steps: [
      "Drop to hands and knees, cover head and neck under a sturdy table, and hold on.",
      "Stay away from glass windows, exterior walls, and tall unsecured furniture.",
      "Do not use elevators; expect aftershocks and evacuate via stairs once shaking stops.",
      "Check for gas leaks before switching lights on; use a flashlight instead of matches.",
    ],
  },
  {
    id: "guide-fire",
    hazard: "Fire",
    title: "Building Fire & Smoke Evacuation",
    steps: [
      "Stay low beneath toxic smoke and crawl toward the nearest marked exit.",
      "Touch closed doors with the back of your hand before opening; if hot, use an alternate route.",
      "Never use elevators during a fire emergency.",
      "If trapped, seal door gaps with wet cloth and signal from a window.",
    ],
  },
  {
    id: "guide-medical",
    hazard: "Medical",
    title: "Severe Bleeding & Trauma First Aid",
    steps: [
      "Apply firm, continuous direct pressure on bleeding wounds using clean cloth or gauze.",
      "Do not move a person with suspected neck or spine injury unless in immediate danger.",
      "Keep the injured person warm, calm, and monitor breathing until paramedics arrive.",
      "Note the victim's blood group and allergies if known.",
    ],
  },
  {
    id: "guide-cyclone",
    hazard: "Cyclone",
    title: "Cyclone & Severe Storm Preparedness",
    steps: [
      "Stay indoors away from windows; shelter in a reinforced interior room.",
      "Keep a 72-hour supply of drinking water, dry food, torch, and power bank ready.",
      "Wait for official clearance before stepping out — the calm 'eye' of the storm is temporary.",
    ],
  },
];
