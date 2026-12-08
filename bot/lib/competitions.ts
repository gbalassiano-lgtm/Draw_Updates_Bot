/** Top competitions watched for draw calendar. */
export type Competition = {
  id: string;
  name: string;
  /** football-data.org competition id when available */
  footballDataId?: number;
  region: string;
};

export const COMPETITIONS: Competition[] = [
  {
    id: "ucl",
    name: "UEFA Champions League",
    footballDataId: 2001,
    region: "Europe",
  },
  {
    id: "uel",
    name: "UEFA Europa League",
    footballDataId: 2146,
    region: "Europe",
  },
  {
    id: "uecl",
    name: "UEFA Europa Conference League",
    footballDataId: 2154,
    region: "Europe",
  },
  {
    id: "lib",
    name: "Copa Libertadores",
    region: "South America",
  },
  {
    id: "sud",
    name: "Copa Sudamericana",
    region: "South America",
  },
  {
    id: "cdb",
    name: "Copa do Brasil",
    region: "Brazil",
  },
  {
    id: "ccc",
    name: "Concacaf Champions Cup",
    region: "North America",
  },
  {
    id: "gold",
    name: "Concacaf Gold Cup",
    region: "North America",
  },
  {
    id: "afcon",
    name: "Africa Cup of Nations",
    region: "Africa",
  },
  {
    id: "acl",
    name: "AFC Champions League Elite",
    region: "Asia",
  },
  {
    id: "facup",
    name: "FA Cup",
    footballDataId: 2139,
    region: "England",
  },
  {
    id: "cdr",
    name: "Copa del Rey",
    region: "Spain",
  },
  {
    id: "cdf",
    name: "Coupe de France",
    region: "France",
  },
  {
    id: "dfb",
    name: "DFB-Pokal",
    region: "Germany",
  },
  {
    id: "coppa",
    name: "Coppa Italia",
    region: "Italy",
  },
  {
    id: "wc",
    name: "FIFA World Cup",
    footballDataId: 2000,
    region: "World",
  },
];

export function competitionById(id: string): Competition | undefined {
  return COMPETITIONS.find((c) => c.id === id);
}
