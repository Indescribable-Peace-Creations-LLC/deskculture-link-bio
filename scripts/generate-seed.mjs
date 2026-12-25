import { readFile, writeFile } from "node:fs/promises";

const source = JSON.parse(await readFile(new URL("../src/data/source-links.json", import.meta.url), "utf8"));

const sampleClicks = [
  42, 18, 7, 63, 11, 29, 54, 88, 21,
  136, 97, 41, 73, 55, 12, 84, 36, 19, 48,
  9, 67, 25, 14, 102, 31, 76, 58, 44, 91,
  16, 38, 5, 27, 1, 0, 22, 49, 33, 61, 8,
];

function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function slug(title, index) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `link-${String(index + 1).padStart(2, "0")}-${base || "item"}`;
}

const rows = [
  {
    id: "featured-chromabars",
    title: source.featured_offer.title,
    url: source.featured_offer.url,
    group: "Featured",
    clicks: 186,
    position: 0,
    active: true,
    isAffiliate: false,
  },
  ...source.links.map((link, index) => ({
    id: slug(link.title, index),
    title: link.title,
    url: link.url,
    group: link.group,
    clicks: sampleClicks[index] ?? 4,
    position: index + 1,
    active: true,
    isAffiliate: Boolean(link.isAffiliate),
  })),
];

if (source.links.length !== 40) {
  throw new Error(`Expected 40 catalog links, found ${source.links.length}`);
}

const inserts = rows
  .map(
    (row) =>
      `  (${sqlString(row.id)}, ${sqlString(row.title)}, ${sqlString(row.url)}, ${sqlString(row.group)}, ${sqlString(row.group)}, ${row.clicks}, ${row.position}, ${row.active}, ${row.isAffiliate})`,
  )
  .join(",\n");

const sql = `-- Seed Denis | deskculture catalog. Click counts are sample demo data.
create table if not exists links (
  id text primary key,
  title text not null,
  url text not null,
  "group" text not null,
  category text not null,
  clicks integer not null default 0,
  position integer not null,
  active boolean not null default true,
  is_affiliate boolean not null default false
);

insert into links (id, title, url, "group", category, clicks, position, active, is_affiliate)
values
${inserts}
on conflict (id) do nothing;
`;

await writeFile(new URL("../migrations/001_create_links.sql", import.meta.url), sql);
console.log(`Wrote ${rows.length} seed rows`);
