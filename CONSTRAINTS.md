# CONSTRAINTS.md — Denis | deskculture Self-Ranking Link-in-Bio Preview

## Requirements
1. Build a responsive, mobile-first public link-in-bio web app for **Denis | deskculture** ("Home office aesthetic · Setup talk | tech talk") using the exact verified links and social profiles in `source-links.json`.
2. **Featured Offer Card at the top**: Highlight Denis's free **Chromabars wallpaper set** (`https://deskculture.gumroad.com/l/chromabars`) above the main gear list with a clear "FREE" badge.
3. **Self-Ranking Link Engine (Guide 38)**:
   - Backed by persistent storage (SQLite or server-backed JSON/DB) with a `links` table (`id`, `title`, `url`, `category`, `clicks`, `position`, `active`, `isAffiliate`).
   - Clicking any link increments its click counter via a real API endpoint (`POST /api/links/:id/click`) and opens the target URL in a new tab (`rel="noopener noreferrer"`).
   - Provide a live **Sort by: Most Tapped (Self-Ranked)** vs **Curated Order** toggle on the public page, plus a **Category filter** (`All`, `What's in my setup`, `Favourite collabs`, `Desk & Peripherals`, `Lighting & Audio`, `Carry & Mobile`) and a quick **Search** box so visitors can find any of the 40+ items instantly.
   - Include a clear "Weekly auto-rank preview" badge and a subtle note that starter click counts are **sample demo data** (never claim they are Denis's real Linktree analytics).
4. **Private Admin Demo Tab / Drawer (`/admin` or modal)**:
   - Lets Denis preview how the creator dashboard works: add, edit, toggle active/inactive, delete links, view live click counts, and trigger a "Run Weekly Re-Rank Now" action that recalculates `position` from `clicks`.
   - Clearly marked as an interactive preview sandbox (and note that production delivery includes private sign-in).
5. **Collab CTA & Social Row**:
   - Clean collab section below the featured offer / footer with "DM me on Instagram" (`https://www.instagram.com/deskculture`) and "Email Denis" (`mailto:info.deskculture@gmail.com`).
   - Social icons for TikTok, Threads, Instagram, and YouTube using exact URLs from `source-links.json`.
6. **Aesthetic & Brand**:
   - Warm, minimalist, architectural home-office aesthetic (matte charcoal/stone dark mode with subtle warm walnut/amber accents, crisp typography, tactile cards, zero Linktree clutter).
   - Include a subtle non-intrusive top banner: "Interactive preview built for Denis | deskculture — sample click counts shown".
7. **Publish live on Grok Build**:
   - Once built and verified, propose/publish the app on Grok Build so Forrest has a live shareable preview URL.

## Out of Scope
- Do NOT claim this is Denis's official live site or that click counts are real historical Linktree analytics.
- Do NOT include dead placeholder links, `TODO`s, or fake external URLs—use only URLs from `source-links.json`.
- Do NOT require login to view the public page or test the interactive demo.
- Do NOT add paid third-party services or external API keys.

## Edge Cases
- Empty search query or category filter with zero matches shows a clean empty state with a "Reset filters" button.
- Click count 0 vs positive numbers renders cleanly (`0 taps`, `1 tap`, `2 taps`).
- Long product titles wrap gracefully without overflowing at 390x844 mobile width or 1280x800 desktop width.
- Network error on click tracking still lets the external link open cleanly without throwing uncaught console errors.
- Admin form rejects empty title or invalid URL (must start with `https://`, `http://`, or `mailto:`).

## Success Criteria
1. App builds cleanly with zero TypeScript/linter/build errors.
2. All links from `source-links.json` render with exact URLs and open properly.
3. Tapping a link increments its click count in persistent storage and updates the UI; toggling "Most Tapped" reorders links accurately by click count.
4. Search and category filters work smoothly and handle zero-match states cleanly.
5. Admin view allows adding, editing, toggling, deleting links, and running "Weekly Re-Rank", with form validation for invalid inputs.
6. Zero console errors and zero failed network requests (4xx/5xx) across both mobile (390x844) and desktop (1280x800) viewports.
7. Published live on Grok Build with a working public URL.

## Test Plan
- Verify initial load at 390x844 and 1280x800 (no horizontal overflow, no overlapping text).
- Click a gear link, verify `POST /api/links/:id/click` returns 200 and click count increments.
- Toggle between "Most Tapped" and "Curated Order" and verify card order changes.
- Type a search query ("Keychron") and a non-matching query ("zzzzz"), verify filtering and empty state.
- Open Admin view, submit invalid empty form (verify validation), add a test link, toggle it, run "Weekly Re-Rank", and delete the test link.
- Check browser console and network requests for zero errors.
