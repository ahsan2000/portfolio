# Ahsan Nawaz — DevOps Engineer Portfolio

A static portfolio led by cloud and DevOps engineering, with full-stack website development, Kotlin Multiplatform apps, domains, DNS, hosting, SSL, and delivery from idea to launch. OneView demonstrates independent ownership of the app, website, and launch.

## Pages

- [Main portfolio](https://ahsan2000.github.io/portfolio/): production work, services, engineering stack, résumé, and contact form.
- [Upwork portfolio](https://ahsan2000.github.io/portfolio/upwork.html): dedicated page for Upwork clients.
- `thank-you.html`: confirmation page opened after the contact API accepts a submission.

## Run locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. No build step is required.

## Active files

The main page (`index.html`) is a scroll-scene experience built on one stylesheet and one script:

- `site.css`: all styles for the main page. Pinned scenes read a single `--p`/`--a` custom property written by JS.
- `site.js`: smooth scroll (Lenis), pinned scenes (hero → manifesto, impact numbers, horizontal work reel, stacking service cards, scroll-drawn delivery pipeline, the “after hours” mind scene that leads into the side projects), chapter indicator, theme switch, cursor, marquee, brief drawer and form submission.
- `assets/vendor/lenis.min.js`: Lenis 1.3.30 smooth scrolling (MIT, see `assets/vendor/lenis-LICENSE.txt`).

Everything degrades to a static, readable page with reduced-motion settings or without JavaScript.

`upwork.html` and `thank-you.html` still use the earlier stylesheets and scripts (`styles.css`, `devops-theme.css`, `cinematic.*`, `scene-scroll.*`, `page-mascot.js`, etc.), so keep those files until those pages are migrated.

## Contact form

Both the inline contact form and the quick-brief drawer submit through FormSubmit to `productsbyahsan@gmail.com`. Inbox delivery requires the service's one-time email activation. Spam protection is a honeypot field; selected service chips arrive as a single `services` field. Failed submissions preserve the draft; API acceptance does not guarantee inbox delivery.

## Deployment

The site uses GitHub Pages with the repository root as its publishing source. Keep the empty `.nojekyll` file in the root so Pages serves the static HTML, CSS, and JavaScript directly.

Commit and push `.nojekyll` with the site updates, then check that the GitHub Pages deployment succeeds. Rerun PageSpeed Insights to measure deployed performance.

## Attribution and license

The main page’s scroll-scene design is original to this portfolio. `upwork.html` still uses the earlier cinematic layout, which adapted the supplied Renando portfolio reference to Ahsan’s own content and assets.

The fox sprites are from Koboyo page-mascot by Kamran Ahmed. Their MIT license is preserved in `assets/page-mascot-LICENSE.txt`. Tool icon sources are documented in `assets/tools/README.md`.

This portfolio is licensed under the [Apache License 2.0](LICENSE).

Typography uses locally hosted Inter, Space Grotesk, and Caveat fonts. Their SIL Open Font License files are included in `assets/fonts/`.
