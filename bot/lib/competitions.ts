/** Top competitions watched for draw calendar. */
export type Competition = {
  id: string;
  name: string;
  /** football-data.org competition id when available */
  footballDataId?: number;
  region: string;
  /** Telegram-friendly flag / badge emoji */
  flag: string;
};

export const COMPETITIONS: Competition[] = [
  {
    id: "ucl",
    name: "UEFA Champions League",
    footballDataId: 2001,
    region: "Europe",
    flag: "🇪🇺⭐",
  },
  {
    id: "uel",
    name: "UEFA Europa League",
    footballDataId: 2146,
    region: "Europe",
    flag: "🇪🇺🟠",
  },
  {
    id: "uecl",
    name: "UEFA Europa Conference League",
    footballDataId: 2154,
    region: "Europe",
    flag: "🇪🇺🟢",
  },
  {
    id: "lib",
    name: "Copa Libertadores",
    region: "South America",
    flag: "🇧🇷🏆",
  },
  {
    id: "sud",
    name: "Copa Sudamericana",
    region: "South America",
    flag: "🇧🇷🟡",
  },
  {
    id: "cdb",
    name: "Copa do Brasil",
    region: "Brazil",
    flag: "🇧🇷",
  },
  {
    id: "ccc",
    name: "Concacaf Champions Cup",
    region: "North America",
    flag: "🌎",
  },
  {
    id: "gold",
    name: "Concacaf Gold Cup",
    region: "North America",
    flag: "🇺🇸🇨🇦",
  },
  {
    id: "afcon",
    name: "Africa Cup of Nations",
    region: "Africa",
    flag: "🌍",
  },
  {
    id: "acl",
    name: "AFC Champions League Elite",
    region: "Asia",
    flag: "🌏",
  },
  {
    id: "facup",
    name: "FA Cup",
    footballDataId: 2139,
    region: "England",
    flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  },
  {
    id: "cdr",
    name: "Copa del Rey",
    region: "Spain",
    flag: "🇪🇸",
  },
  {
    id: "cdf",
    name: "Coupe de France",
    region: "France",
    flag: "🇫🇷",
  },
  {
    id: "dfb",
    name: "DFB-Pokal",
    region: "Germany",
    flag: "🇩🇪",
  },
  {
    id: "coppa",
    name: "Coppa Italia",
    region: "Italy",
    flag: "🇮🇹",
  },
  {
    id: "wc",
    name: "FIFA World Cup",
    footballDataId: 2000,
    region: "World",
    flag: "🏆",
  },
];

export function competitionById(id: string): Competition | undefined {
  return COMPETITIONS.find((c) => c.id === id);
}
