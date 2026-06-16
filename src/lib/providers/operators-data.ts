import type { OperatorSide } from "./types";

// Canonical operator roster (names, side, role) used as the baseline for the
// global operator meta page and to enrich provider data with role labels.
// Roles are simplified categories.
export interface OperatorMeta {
  name: string;
  side: OperatorSide;
  role: string;
}

export const OPERATORS: OperatorMeta[] = [
  // Attackers
  { name: "Sledge", side: "ATTACKER", role: "Breach" },
  { name: "Thatcher", side: "ATTACKER", role: "Anti-Gadget" },
  { name: "Ash", side: "ATTACKER", role: "Front Line" },
  { name: "Thermite", side: "ATTACKER", role: "Breach" },
  { name: "Twitch", side: "ATTACKER", role: "Anti-Gadget" },
  { name: "Montagne", side: "ATTACKER", role: "Front Line" },
  { name: "Glaz", side: "ATTACKER", role: "Intel" },
  { name: "Fuze", side: "ATTACKER", role: "Map Control" },
  { name: "Blitz", side: "ATTACKER", role: "Front Line" },
  { name: "IQ", side: "ATTACKER", role: "Anti-Gadget" },
  { name: "Buck", side: "ATTACKER", role: "Breach" },
  { name: "Blackbeard", side: "ATTACKER", role: "Front Line" },
  { name: "Capitão", side: "ATTACKER", role: "Map Control" },
  { name: "Hibana", side: "ATTACKER", role: "Breach" },
  { name: "Jackal", side: "ATTACKER", role: "Intel" },
  { name: "Ying", side: "ATTACKER", role: "Map Control" },
  { name: "Zofia", side: "ATTACKER", role: "Front Line" },
  { name: "Dokkaebi", side: "ATTACKER", role: "Intel" },
  { name: "Lion", side: "ATTACKER", role: "Intel" },
  { name: "Finka", side: "ATTACKER", role: "Support" },
  { name: "Maverick", side: "ATTACKER", role: "Breach" },
  { name: "Nomad", side: "ATTACKER", role: "Map Control" },
  { name: "Gridlock", side: "ATTACKER", role: "Map Control" },
  { name: "Nøkk", side: "ATTACKER", role: "Intel" },
  { name: "Amaru", side: "ATTACKER", role: "Front Line" },
  { name: "Kali", side: "ATTACKER", role: "Anti-Gadget" },
  { name: "Iana", side: "ATTACKER", role: "Intel" },
  { name: "Ace", side: "ATTACKER", role: "Breach" },
  { name: "Zero", side: "ATTACKER", role: "Intel" },
  { name: "Flores", side: "ATTACKER", role: "Anti-Gadget" },
  { name: "Osa", side: "ATTACKER", role: "Front Line" },
  { name: "Sens", side: "ATTACKER", role: "Map Control" },
  { name: "Grim", side: "ATTACKER", role: "Intel" },
  { name: "Brava", side: "ATTACKER", role: "Anti-Gadget" },
  { name: "Ram", side: "ATTACKER", role: "Breach" },
  { name: "Deimos", side: "ATTACKER", role: "Intel" },
  // Defenders
  { name: "Smoke", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Mute", side: "DEFENDER", role: "Anti-Gadget" },
  { name: "Castle", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Pulse", side: "DEFENDER", role: "Intel" },
  { name: "Doc", side: "DEFENDER", role: "Support" },
  { name: "Rook", side: "DEFENDER", role: "Support" },
  { name: "Kapkan", side: "DEFENDER", role: "Trapper" },
  { name: "Tachanka", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Jäger", side: "DEFENDER", role: "Anti-Gadget" },
  { name: "Bandit", side: "DEFENDER", role: "Anti-Gadget" },
  { name: "Frost", side: "DEFENDER", role: "Trapper" },
  { name: "Valkyrie", side: "DEFENDER", role: "Intel" },
  { name: "Caveira", side: "DEFENDER", role: "Intel" },
  { name: "Echo", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Mira", side: "DEFENDER", role: "Intel" },
  { name: "Lesion", side: "DEFENDER", role: "Trapper" },
  { name: "Ela", side: "DEFENDER", role: "Trapper" },
  { name: "Vigil", side: "DEFENDER", role: "Anti-Intel" },
  { name: "Maestro", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Alibi", side: "DEFENDER", role: "Trapper" },
  { name: "Clash", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Kaid", side: "DEFENDER", role: "Anti-Gadget" },
  { name: "Mozzie", side: "DEFENDER", role: "Anti-Intel" },
  { name: "Warden", side: "DEFENDER", role: "Support" },
  { name: "Goyo", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Wamai", side: "DEFENDER", role: "Anti-Gadget" },
  { name: "Oryx", side: "DEFENDER", role: "Roamer" },
  { name: "Melusi", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Aruni", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Thunderbird", side: "DEFENDER", role: "Support" },
  { name: "Thorn", side: "DEFENDER", role: "Trapper" },
  { name: "Azami", side: "DEFENDER", role: "Anti-Entry" },
  { name: "Solis", side: "DEFENDER", role: "Intel" },
  { name: "Fenrir", side: "DEFENDER", role: "Trapper" },
  { name: "Tubarão", side: "DEFENDER", role: "Anti-Gadget" },
  { name: "Skopós", side: "DEFENDER", role: "Intel" },
];

export const RANKS = [
  "Copper V", "Copper IV", "Copper III", "Copper II", "Copper I",
  "Bronze V", "Bronze IV", "Bronze III", "Bronze II", "Bronze I",
  "Silver V", "Silver IV", "Silver III", "Silver II", "Silver I",
  "Gold V", "Gold IV", "Gold III", "Gold II", "Gold I",
  "Platinum V", "Platinum IV", "Platinum III", "Platinum II", "Platinum I",
  "Emerald V", "Emerald IV", "Emerald III", "Emerald II", "Emerald I",
  "Diamond V", "Diamond IV", "Diamond III", "Diamond II", "Diamond I",
  "Champion",
] as const;

// Most recent first-to-last; the last entry is treated as the "current" season.
export const SEASONS = ["Y9S4", "Y10S1", "Y10S2", "Y10S3", "Y10S4", "Y11S1", "Y11S2"] as const;

/** Map an MMR value to a rank label (approximate Siege banding). */
export function mmrToRank(mmr: number): string {
  const bands: [number, string][] = [
    [1100, "Copper"], [1600, "Bronze"], [2100, "Silver"], [2600, "Gold"],
    [3200, "Platinum"], [3700, "Emerald"], [4400, "Diamond"], [Infinity, "Champion"],
  ];
  for (const [ceiling, name] of bands) {
    if (mmr < ceiling) {
      if (name === "Champion") return "Champion";
      const tier = Math.min(5, Math.max(1, 5 - Math.floor(((ceiling - mmr) / 500) * 5)));
      return `${name} ${["I", "II", "III", "IV", "V"][tier - 1]}`;
    }
  }
  return "Champion";
}
