# Pallow website

Plain HTML, CSS and one small script. No build step, no cookies, no outside requests.

| File | What it is |
|---|---|
| `index.html` | The main page |
| `privacy.html` | Privacy policy, served at `/privacy` |
| `404.html` | Shown for addresses that don't exist |
| `styles.css` | Looks, the seams that sew themselves as you scroll, and the friend page that scrolls inside its phone |
| `main.js` | Everything you can play with, one block each: the cushions you can throw, the try-it note, the door, the search, the privacy switch and the evening sofa |
| `img/sofa-*.svg`, `img/cushions/` | Drawn by `npm run art` in `../app`, the same art the app uses |
| `img/friend.webp` | A photo of a made-up friend's page in the app |
| `og.png` | The picture shown when someone shares the link |

## See it on your computer

    cd website
    python3 -m http.server 8000

Then open http://localhost:8000. This simple server needs `/privacy.html` instead of `/privacy`.

## Good to know

- The friends, notes and facts on the page are made up. They live in `main.js` (`NOTES`, `FRIENDS`, `KEPT`).
- What people type into the page is never sent anywhere.
- With "reduce motion" switched on, everything still works but nothing flies about. Without JavaScript, the text and pictures are all still there.
- If the app starts sending something new to be sorted, update the list in the privacy section and `privacy.html`.

## Put it online

Upload this folder to a host that serves `privacy.html` at `/privacy` and shows `404.html` for missing pages. Cloudflare Pages, Netlify and GitHub Pages do both. The site must sit at the top of a domain, not in a subfolder.

Before that:

- [ ] Own `pallow.app`. If the address changes, replace it in every `.html` file, `robots.txt` and `sitemap.xml`.
- [ ] Make sure `hello@pallow.app` receives email. Both big buttons and the privacy policy use it.
- [ ] Add the legal name and postal address of whoever runs Pallow to `privacy.html` (look for "Before publishing"), and have the policy checked by a lawyer.

## When the app is on Google Play

In `index.html`, point the two "Tell me when it's out" buttons at the Play page and reword them, along with "Coming soon to Android" and the first and third questions.
