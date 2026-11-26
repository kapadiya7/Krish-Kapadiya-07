# Krish Kapadiya — Portfolio

Static site. No build step, no npm. Three.js + GSAP via CDN.

```
index.html      markup
style.css       all styling + colour tokens (:root)
script.js       3D scene, scroll logic, projects/services/skills data, booking form
robots.txt      crawler rules (search engines + AI crawlers)
sitemap.xml     page list for search engines
llms.txt        plain-text summary for AI assistants
tools/prerender.js   bakes projects/services from script.js into index.html for crawlers
favicon.ico, favicon-192.png, apple-touch-icon.png   site icons
assets/
  krish-kapadiya.jpg  hero portrait (also the link-preview image)
  portrait.jpg  older portrait (unused)
  avatar.jpg    square crop (source of the favicons)
```

## Run locally

Open `index.html` in a browser. That's it.

For a local server (recommended, avoids any file:// quirks):

```bash
python3 -m http.server 5173
# then visit http://localhost:5173
```

## Deploy

**Vercel** — push to GitHub, import the repo at vercel.com, framework preset
"Other", leave build command and output directory empty. Or from the CLI:

```bash
npm i -g vercel
vercel
```

**GitHub Pages** — push, then Settings → Pages → Deploy from branch → `main` / `root`.

## Common edits

| What | Where |
|---|---|
| Colours (UI) | `:root` in `style.css` |
| Colours (3D scene) | `PALETTE` at the top of `script.js` |
| Project links | `LINKS` at the top of `script.js` |
| WhatsApp / email | `WHATSAPP`, `EMAIL` in `script.js` |
| Projects | `PROJECTS` array in `script.js` |
| Services | `SERVICES` array in `script.js` |
| Skills | `SKILLS` array in `script.js` |
| Portrait | replace `assets/krish-kapadiya.jpg` (also used for link previews) |
| Favicon | `favicon.ico`, `favicon-192.png`, `apple-touch-icon.png` in the project root |
| 3D pipeline nodes | `NODES` / `EDGES` / `PATH` in `script.js` |

## SEO, AEO and GEO

| What | Where | Why |
|---|---|---|
| Title, description, keywords, canonical, geo tags, Open Graph, Twitter | `<head>` of `index.html` | Search result text, local (Ahmedabad) signals, link previews |
| JSON-LD graph: WebSite, ProfilePage, Person, ProfessionalService, ItemList of projects, FAQPage | `<head>` of `index.html` | Tells Google and AI assistants who Krish is, what he offers, and what he built |
| FAQ section | `#faq` in `index.html` | Direct answers that Google and AI answer engines can quote (AEO) |
| Static copy of projects and services | `PRERENDER` blocks in `index.html` | Crawlers that don't run JavaScript (most AI bots) can read the work |
| `llms.txt` | project root | Plain-text summary for ChatGPT, Perplexity, Claude and Gemini (GEO) |
| `robots.txt` | project root | Allows search engines and AI crawlers; points to the sitemap |
| `sitemap.xml` | project root | Page and image list for search engines |

**Rules to keep it working**

- After editing `PROJECTS`, `SERVICES`, `ENGAGE` or `LINKS` in `script.js`, run `node tools/prerender.js`
  so the static copy in `index.html` matches.
- The FAQ answers in the JSON-LD and in the visible `#faq` section must stay word-for-word identical.
- When content changes, update `dateModified` in the JSON-LD, `<lastmod>` in `sitemap.xml`, and `llms.txt`.

**Custom domain:** replace `https://krish-kapadiya-07.vercel.app` in `index.html` (canonical, hreflang,
`og:url`, `og:image`, `twitter:image`, JSON-LD), `robots.txt`, `sitemap.xml` and `llms.txt`.
Then add the new domain in Google Search Console and submit `sitemap.xml`.
