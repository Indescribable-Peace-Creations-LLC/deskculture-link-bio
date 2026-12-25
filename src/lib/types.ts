export type LinkRecord = {
  id: string;
  title: string;
  url: string;
  group: string;
  category: string;
  clicks: number;
  position: number;
  active: boolean;
  isAffiliate: boolean;
};

export type LinkInput = {
  title: string;
  url: string;
  group: string;
  isAffiliate?: boolean;
  active?: boolean;
};

export type SortMode = "ranked" | "curated";

export const CATALOG_GROUPS = ["What's in my setup", "Favourite collabs"] as const;

export const FEATURED_ID = "featured-chromabars";
