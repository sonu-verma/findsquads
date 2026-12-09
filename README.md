# SportsSquad — clickable prototype (static site)

29 connected screens, no backend, no build step. Plain HTML + a small runtime (`support.js`).

## Run locally

```powershell
cd prototype-web
python -m http.server 8080
```

Open http://localhost:8080 — it starts on the Splash screen. On a laptop the app sits in a phone
frame; on a phone it fills the screen.

(Opening `Main.dc.html` by double-clicking also works in most browsers, but a local server is more reliable.)

## Share with other people

Pick one — all are free:

- **Netlify Drop (fastest):** go to https://app.netlify.com/drop and drag the `prototype-web` folder
  onto the page. You get a public link in seconds.
- **Vercel:** `npx vercel deploy prototype-web` (needs Node.js), then follow the prompts.
- **GitHub Pages:** push this folder to a GitHub repo, then Settings → Pages → deploy from branch.

The link opens `index.html`, which forwards to the Splash screen. Viewers can tap through from there.

## Files

- `Main.dc.html` … `BookingConfirmed.dc.html` — one file per screen (same source as the Claude canvas).
- `support.js` — renders each screen's `{{…}}` placeholders, tabs, toggles and selections.
- `index.html` — entry point.

To change a screen, edit its `.dc.html` file (copy is plain text in the markup), or regenerate every
screen with `python ../prototype/gen.py <folder>` and copy the `.dc.html` files back here.
