"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import source from "@/data/source-links.json";
import { AdminPanel } from "@/components/AdminPanel";
import { socialIcon } from "@/components/SocialIcons";
import type { LinkRecord, SortMode } from "@/lib/types";
import { CATALOG_GROUPS, FEATURED_ID } from "@/lib/types";
import { tapLabel } from "@/lib/validation";

type LinkBioAppProps = {
  startInAdmin?: boolean;
  canAdmin?: boolean;
  initialLinks: LinkRecord[];
  initialError?: string;
};

const FOCUS_RING =
  "focus-visible:ring-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

export function LinkBioApp({
  startInAdmin = false,
  canAdmin = false,
  initialLinks,
  initialError = "",
}: LinkBioAppProps) {
  const [links, setLinks] = useState<LinkRecord[]>(initialLinks);
  const [sortMode, setSortMode] = useState<SortMode>("curated");
  const [group, setGroup] = useState("All");
  const [query, setQuery] = useState("");
  const [adminOpen, setAdminOpen] = useState(startInAdmin);
  const [loadError, setLoadError] = useState(initialError);

  const loadLinks = useCallback(async () => {
    try {
      const response = await fetch("/api/links", { cache: "no-store" });
      if (!response.ok) {
        setLoadError("Could not load the catalog.");
        return;
      }
      const data = (await response.json()) as { links: LinkRecord[] };
      setLinks(data.links);
      setLoadError("");
    } catch {
      setLoadError("Could not load the catalog.");
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLinks();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLinks]);

  const featured = links.find((link) => link.id === FEATURED_ID) ?? null;
  const catalog = links.filter((link) => link.id !== FEATURED_ID);
  const topClickedIds = useMemo(() => {
    return new Set(
      [...catalog]
        .sort((a, b) => b.clicks - a.clicks || a.position - b.position)
        .slice(0, 3)
        .map((link) => link.id),
    );
  }, [catalog]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = catalog.filter((link) => {
      const groupOk = group === "All" || link.group === group;
      const searchOk = !needle || link.title.toLowerCase().includes(needle);
      return groupOk && searchOk;
    });
    return filtered.sort((a, b) => {
      if (sortMode === "ranked") {
        return b.clicks - a.clicks || a.position - b.position;
      }
      return a.position - b.position || a.title.localeCompare(b.title);
    });
  }, [catalog, group, query, sortMode]);

  function resetFilters() {
    setQuery("");
    setGroup("All");
  }

  function showGroup(nextGroup: string) {
    setQuery("");
    setGroup(nextGroup);
  }

  async function trackClick(id: string) {
    try {
      const response = await fetch(`/api/links/${id}/click`, { method: "POST" });
      if (!response.ok) return;
      const data = (await response.json()) as { link: LinkRecord };
      setLinks((current) => current.map((link) => (link.id === id ? data.link : link)));
    } catch {
      // The destination still opens through the native link.
    }
  }

  const bioParts = source.creator.bio.split(" · ");

  return (
    <>
      <a className={`skip-link ${FOCUS_RING}`} href="#catalog-heading">
        Skip to gear list
      </a>
      <div className="preview-bar">
        Interactive preview built for Denis | deskculture. Sample click counts shown.
      </div>
      <div className="shell">
        <header className="hero">
          <div>
            <h1>{source.creator.name}</h1>
            <p className="bio">{bioParts[0]}</p>
            {bioParts[1] ? <p className="muted">{bioParts[1]}</p> : null}
          </div>
          <nav className="social-row" aria-label="Social profiles">
            {source.socials.map((social) => {
              const Icon = socialIcon(social.platform);
              return (
                <a
                  key={social.platform}
                  className={`social-link ${FOCUS_RING}`}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon />
                  {social.platform}
                </a>
              );
            })}
          </nav>
        </header>

        <main>
          {featured ? (
            <a
              className={`featured ${FOCUS_RING}`}
              href={featured.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void trackClick(featured.id)}
            >
              <div>
                <h2>{source.featured_offer.title}</h2>
                <p className="muted">{source.featured_offer.subtitle}</p>
              </div>
              <div className="featured-meta">
                <span>Free</span>
                <span>{tapLabel(featured.clicks)} in this sample</span>
              </div>
            </a>
          ) : null}

          <section className="catalog" aria-labelledby="catalog-heading">
            <div>
              <h2 id="catalog-heading" tabIndex={-1}>
                Gear list
              </h2>
              <p className="note">Sample tap counts, not Linktree analytics.</p>
            </div>

            <search className="controls">
              <div className="search-wrap">
                <label htmlFor="link-search">Search gear</label>
                <input
                  id="link-search"
                  className={FOCUS_RING}
                  type="search"
                  name="q"
                  placeholder="Keychron"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <div>
                <p className="meta" id="sort-label">
                  Sort by sample taps
                </p>
                <div className="tab-row" role="group" aria-labelledby="sort-label">
                  <button
                    type="button"
                    className={`tab ${FOCUS_RING}`}
                    aria-pressed={sortMode === "ranked"}
                    onClick={() => setSortMode("ranked")}
                  >
                    Most tapped
                  </button>
                  <button
                    type="button"
                    className={`tab ${FOCUS_RING}`}
                    aria-pressed={sortMode === "curated"}
                    onClick={() => setSortMode("curated")}
                  >
                    Curated order
                  </button>
                </div>
              </div>
              <div>
                <p className="meta" id="group-label">
                  Filter by group
                </p>
                <div className="tab-row" role="group" aria-labelledby="group-label">
                  {["All", ...CATALOG_GROUPS].map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`tab ${FOCUS_RING}`}
                      aria-pressed={group === item}
                      onClick={() => setGroup(item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </search>

            {loadError ? (
              <p className="field-error" role="alert">
                {loadError}
              </p>
            ) : null}

            {visible.length === 0 ? (
              <div className="empty-state">
                <h3>No gear matches</h3>
                <p className="muted">
                  Nothing in this search or group. Reset the filters, or open a group below.
                </p>
                <button
                  type="button"
                  className={`primary-btn ${FOCUS_RING}`}
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
                <div className="empty-suggestions">
                  <p className="meta">Suggested groups</p>
                  <div className="tab-row">
                    {CATALOG_GROUPS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`tab ${FOCUS_RING}`}
                        onClick={() => showGroup(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <ul className="link-list">
                {visible.map((link) => (
                  <li key={link.id}>
                    <a
                      className={`item ${FOCUS_RING}${topClickedIds.has(link.id) ? " item-top" : ""}`}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => void trackClick(link.id)}
                    >
                      <h3>{link.title}</h3>
                      <div className="item-meta">
                        <span>{link.group}</span>
                        <span>{tapLabel(link.clicks)}</span>
                        {link.isAffiliate ? <span>Affiliate</span> : null}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="collab" aria-labelledby="collab-heading">
            <div>
              <h2 id="collab-heading">Work with Denis</h2>
              <p className="muted">Send a note on Instagram or by email.</p>
            </div>
            <div className="collab-actions">
              <a
                className={FOCUS_RING}
                href={source.collab_links[0].url}
                target="_blank"
                rel="noopener noreferrer"
              >
                DM me on Instagram
              </a>
              <a className={FOCUS_RING} href={source.collab_links[1].url} rel="noopener noreferrer">
                Email Denis
              </a>
            </div>
          </section>
        </main>

        <footer className="footer">
          <p>This preview is not Denis’s live site. Tap counts are sample data.</p>
          <button
            type="button"
            className={`admin-launch ${FOCUS_RING}`}
            aria-expanded={adminOpen}
            aria-controls="admin-dialog"
            onClick={() => setAdminOpen(true)}
          >
            Open admin demo
          </button>
        </footer>
      </div>

      <AdminPanel
        open={adminOpen}
        canAdmin={canAdmin}
        onClose={() => setAdminOpen(false)}
        onChanged={loadLinks}
      />
    </>
  );
}
