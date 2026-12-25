import { randomUUID } from "node:crypto";
import { sql } from "./db";
import type { LinkInput, LinkRecord } from "./types";
import { validateLinkFields } from "./validation";

type LinkRow = {
  id: string;
  title: string;
  url: string;
  group: string;
  category: string;
  clicks: number;
  position: number;
  active: boolean;
  is_affiliate: boolean;
};

function mapRow(row: LinkRow): LinkRecord {
  return {
    id: row.id,
    title: row.title,
    url: row.url,
    group: row.group,
    category: row.category,
    clicks: Number(row.clicks),
    position: Number(row.position),
    active: Boolean(row.active),
    isAffiliate: Boolean(row.is_affiliate),
  };
}

const SELECT = `select id, title, url, "group", category, clicks, position, active, is_affiliate from links`;

export async function listLinks(options?: { includeInactive?: boolean }): Promise<LinkRecord[]> {
  const rows = options?.includeInactive
    ? await sql<LinkRow>(`${SELECT} order by position asc, title asc`)
    : await sql<LinkRow>(`${SELECT} where active = true order by position asc, title asc`);
  return rows.map(mapRow);
}

export async function getLink(id: string): Promise<LinkRecord | null> {
  const rows = await sql<LinkRow>(`${SELECT} where id = $1`, [id]);
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function incrementClick(id: string): Promise<LinkRecord | null> {
  const rows = await sql<LinkRow>(
    `update links set clicks = clicks + 1 where id = $1 and active = true returning id, title, url, "group", category, clicks, position, active, is_affiliate`,
    [id],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function createLink(input: LinkInput): Promise<LinkRecord> {
  const validated = validateLinkFields(input);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const maxRows = await sql<{ max: number | null }>("select max(position) as max from links");
  const position = Number(maxRows[0]?.max ?? 0) + 1;
  const id = `custom-${randomUUID()}`;
  const rows = await sql<LinkRow>(
    `insert into links (id, title, url, "group", category, clicks, position, active, is_affiliate)
     values ($1, $2, $3, $4, $5, 0, $6, $7, $8)
     returning id, title, url, "group", category, clicks, position, active, is_affiliate`,
    [
      id,
      validated.title,
      validated.url,
      validated.group,
      validated.group,
      position,
      input.active ?? true,
      Boolean(input.isAffiliate),
    ],
  );
  return mapRow(rows[0]);
}

export async function updateLink(
  id: string,
  input: Partial<LinkInput> & { clicks?: number; position?: number },
): Promise<LinkRecord | null> {
  const current = await getLink(id);
  if (!current) return null;

  const nextTitle = input.title ?? current.title;
  const nextUrl = input.url ?? current.url;
  const nextGroup = input.group ?? current.group;
  const validated = validateLinkFields({ title: nextTitle, url: nextUrl, group: nextGroup });
  if (!validated.ok) {
    throw new Error(validated.error);
  }

  const rows = await sql<LinkRow>(
    `update links
     set title = $2,
         url = $3,
         "group" = $4,
         category = $5,
         active = $6,
         is_affiliate = $7
     where id = $1
     returning id, title, url, "group", category, clicks, position, active, is_affiliate`,
    [
      id,
      validated.title,
      validated.url,
      validated.group,
      validated.group,
      input.active ?? current.active,
      input.isAffiliate ?? current.isAffiliate,
    ],
  );
  return rows[0] ? mapRow(rows[0]) : null;
}

export async function deleteLink(id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>("delete from links where id = $1 returning id", [id]);
  return rows.length > 0;
}

export async function rerankByClicks(): Promise<LinkRecord[]> {
  const catalog = await sql<LinkRow>(
    `${SELECT} where "group" <> 'Featured' order by clicks desc, position asc, title asc`,
  );
  for (const [index, row] of catalog.entries()) {
    await sql("update links set position = $2 where id = $1", [row.id, index + 1]);
  }
  await sql(`update links set position = 0 where "group" = 'Featured'`);
  return listLinks({ includeInactive: true });
}
