/** Official / primary pages to scrape for draw date updates. */
export type ResearchSource = {
  id: string;
  label: string;
  url: string;
  competitionIds: string[];
};

export const RESEARCH_SOURCES: ResearchSource[] = [
  {
    id: "uefa-2026-calendar",
    label: "UEFA 2026 European football calendar",
    url: "https://www.uefa.com/news-media/news/02a0-1f71bdf70a9a-b6067bd647f2-1000--2026-european-football-calendar-dates-for-all-uefa-competiti/",
    competitionIds: ["ucl", "uel", "uecl"],
  },
  {
    id: "uefa-ucl-2026-27",
    label: "UEFA Champions League 2026/27 dates",
    url: "https://www.uefa.com/uefachampionsleague/news/02a6-20d57cfcd03e-407c22a7f465-1000--2026-27-champions-league-teams-dates-draws-format-final/",
    competitionIds: ["ucl"],
  },
  {
    id: "conmebol",
    label: "CONMEBOL news",
    url: "https://www.conmebol.com/",
    competitionIds: ["lib", "sud"],
  },
  {
    id: "cbf",
    label: "CBF Copa do Brasil",
    url: "https://www.cbf.com.br/futebol-brasileiro/competicoes/copa-brasil-masculino",
    competitionIds: ["cdb"],
  },
  {
    id: "concacaf",
    label: "Concacaf news",
    url: "https://www.concacaf.com/news/",
    competitionIds: ["ccc", "gold"],
  },
  {
    id: "thefa-cups",
    label: "The FA Cups",
    url: "https://www.thefa.com/competitions",
    competitionIds: ["facup"],
  },
  {
    id: "rfef",
    label: "RFEF Copa del Rey",
    url: "https://www.rfef.es/",
    competitionIds: ["cdr"],
  },
  {
    id: "fff",
    label: "FFF Coupe de France",
    url: "https://www.fff.fr/competition/coupe-de-france",
    competitionIds: ["cdf"],
  },
  {
    id: "dfb",
    label: "DFB-Pokal",
    url: "https://www.dfb.de/dfb-pokal/",
    competitionIds: ["dfb"],
  },
  {
    id: "figc",
    label: "FIGC Coppa Italia",
    url: "https://www.figc.it/",
    competitionIds: ["coppa"],
  },
  {
    id: "caf",
    label: "CAF",
    url: "https://www.cafonline.com/",
    competitionIds: ["afcon"],
  },
];

export function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
