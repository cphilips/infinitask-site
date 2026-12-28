# InfiniTask website

> **The new design is the main site (December 2026).** The previous design is kept
> whole in `old/`, with its own CSS, JS, images and README, and is published at
> `/old/`. It asks search engines to skip it. Don't build on it: change the pages here.

Three static pages. No build step, no npm, no framework.

```
index.html              landing page
support.html            help articles + contact     (your App Store Support URL)
privacy.html            privacy policy              (your App Store Privacy Policy URL)
css/new.css             every token and every layout rule
js/new.js               menu, themes, Pro windows, support search, sign-up form
js/infinity-light.js    the Infinity theme's moving light, from the app's ProLight.swift
fonts/                  self-hosted Nunito and Hanken Grotesk (SIL OFL), nothing from Google
img/                    icons, artwork, device frames and app screenshots
tools/render-light.py   draws the hero and Pro light artwork
old/                    the previous design
```

Full-resolution screenshots (1206 × 2622, straight off the iPhone 17 Pro
simulator) are **not** in this folder. They live in
`../App Store Screenshots/` so the deployable site stays small. Those are the
ones to upload to App Store Connect.

---

## Preview it locally

> **Use the `~/infinitask-site` shortcut, not the real path.** The folder lives
> under `iPhaze/✂️ Design/`, and the emoji gets stripped when you paste that
> path into Terminal, which makes `cd` fail with a confusing
> "No such file or directory". The shortcut avoids it entirely. It is a
> symlink, so it always points at the real folder.


```bash
cd ~/infinitask-site
python3 -m http.server 8080
```

Then open <http://localhost:8080>. Stop it with Ctrl-C.

You can also just double-click `index.html`, though the launch form behaves
better over `http://` than `file://`.

---

## Before it goes live

1. **Set the email address.** `support@infinitask.app` appears in
   `index.html`, `support.html`, `privacy.html` and `js/new.js`. Change it
   everywhere, or set up that address.
2. **Wire up the signup form.** Open `js/new.js` and put your endpoint in
   `SIGNUP_ENDPOINT` at the top. [Formspree](https://formspree.io) or
   [Buttondown](https://buttondown.email) both work with no backend. Left
   empty, the form falls back to opening the visitor's email app, so the page
   is never broken.
3. **Swap the launch CTAs.** When the app ships, three things point at the
   `#get` section instead of the App Store, because there is nothing to link
   to yet:
   - the **Get InfiniTask** button in the bar, `btn--bar` in all three pages
   - the hero's "Coming soon to the App Store" button in `index.html`
   - the **Coming soon** badge on the platform card in `index.html`

   Replace all three with your real `https://apps.apple.com/...` URL.
4. **Check the date** at the top of `privacy.html` still reflects the last
   real change.

---

## Hosting on GitHub Pages

The repo is already initialised here with a first commit on `main`. Everything
below runs from this folder.

### 1. Create the repo on GitHub

Make a **new, empty, public** repo called `infinitask-site` (no README, no
.gitignore, no licence, or the first push will be rejected).

> Public matters: Pages from a *private* repo needs GitHub Pro. This repo holds
> only the marketing site, so publishing it costs you nothing. Your app source
> stays where it is, in the separate `cphilips/InfiniTask` repo.

### 2. Push it

```bash
cd ~/infinitask-site
git remote add origin git@github.com:cphilips/infinitask-site.git
git push -u origin main
```

### 3. Turn Pages on

Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch `main`,
folder `/ (root)` → Save. First build takes a minute or two.

Live at **https://cphilips.github.io/infinitask-site/**

Every asset path is relative, so the site works at that subpath *and* at a root
domain later with no edits.

### 4. Later: your own domain

Once you own it, two halves:

**On GitHub** — Settings → Pages → Custom domain → enter it → Save. That writes
a `CNAME` file into the repo, so `git pull` afterwards. Tick **Enforce HTTPS**
once the certificate is issued (can take up to an hour).

**At your registrar** — for an apex domain like `infinitask.app`, four A records:

```
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

For `www.` instead, a single CNAME record pointing at `cphilips.github.io`.

Then update the App Store Connect Support and Privacy URLs to the new domain.

### Updating the site afterwards

```bash
cd ~/infinitask-site
git add -A
git commit -m "Update site"
git push
```

Pages redeploys on every push to `main`.

---

## Hosting elsewhere

Any static host works. Drag this whole folder onto:

- **Netlify** — drop it at <https://app.netlify.com/drop>, done in seconds
- **Cloudflare Pages** — free, fast, custom domain included
- **Vercel** — `vercel deploy` from this folder

Apple needs both of these live and public before you submit:

| App Store Connect field | Page |
|---|---|
| Support URL | `support.html` |
| Privacy Policy URL | `privacy.html` |

A broken Support URL is the single most common App Store rejection, so click
both once they are live.

---

## A note on caching

The three pages load the CSS and JS with a version on the end, e.g.
`css/new.css?v=20261227n`. **Change it in all three pages whenever you edit a CSS or
JS file**, or browsers will keep serving the old copy. Any new value works.

Without this, a CSS change can look like it did not work at all. It cost us
several rounds of confusion before it was added.

---

## How the design system works

The colours in `css/new.css` come from the app's `Theme.swift`. **If a token changes,
change it there first, then mirror it here.**

- **Type.** Body text asks for `ui-rounded` first, which is SF Pro Rounded on Apple
  devices, with Nunito as the fallback. Headings use Hanken Grotesk: light for the two
  largest sizes, medium for smaller ones.
- **The logo.** The app's `Logomark-white` is used as a **CSS mask** (`.wordmark`) and
  painted with `currentColor`, so it turns dark or white to suit what's behind it.
- **Folder colours** use the names customers see, not the enum cases. In the
  code `teal` renders as "Green", `blurple` as "Lavender", `gold` as
  "Manilla", `black` as "Orange", `slate` as "Grey" and `cyan` as "Teal".

Light and dark both follow the visitor's system setting automatically.

---

## Known gaps

- **No SVG logo exists anywhere in the project.** `wordmark-white.png` is a
  900 × 170 raster. It is sharp enough for the sizes used here, but an SVG cut
  from `InfiniTask III.sketch` would be better, and would drop straight into
  the same mask rules.
- **Testimonials and press quotes are deliberately absent.** The app has not
  shipped, so there is nothing true to put there yet.
