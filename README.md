# Krish Kapadiya — Portfolio

Static site. No build step, no npm. Three.js + GSAP via CDN.

```
index.html      markup
style.css       all styling + colour tokens (:root)
script.js       3D scene, scroll logic, projects/services/skills data, booking form
assets/
  portrait.jpg  hero portrait
  avatar.jpg    square crop (spare)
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
| Portrait | replace `assets/portrait.jpg` |
| 3D pipeline nodes | `NODES` / `EDGES` / `PATH` in `script.js` |
