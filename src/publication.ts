type Snapshot = {
  docsy?: {
    name: string;
    description: string;
    android: string;
    ios: string;
    visible: number;
  };
  translations?: { locale: string; key: string; value: string }[];
  tools?: {
    id: string;
    category: number;
    description: string;
    enabled: number;
  }[];
  guides?: { slug: string; title: string; body: string }[];
  seo?: {
    path: string;
    canonical: string;
    description: string;
    title: string;
    indexed: number;
  }[];
};
import data from "./published.json" with { type: "json" };
export const publication: Snapshot = data;
export function metadata(path: string) {
  const row = publication.seo?.find(
    (x) => x.path.replace(/\/$/, "") === path.replace(/\/$/, ""),
  );
  if (row?.canonical && !/^\/(?:[a-z0-9-]+\/)*$/.test(row.canonical))
    throw Error("Invalid canonical path");
  return row;
}
