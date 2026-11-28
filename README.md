# Ravindra Singh Nagarkoti — Portfolio

Personal portfolio: a single-page, fully animated site in an oat milk × forest green palette with glassmorphism.

## Stack

- Plain HTML, CSS and JavaScript (no build step)
- [GSAP](https://gsap.com/) + ScrollTrigger for animations
- [Lenis](https://lenis.darkroom.engineering/) for smooth scrolling

## Structure

```
index.html        page content
css/tokens.css    design tokens: colors, type scale, spacing, radius, shadows, motion
css/style.css     components and sections (reads tokens only)
js/main.js        loader, scroll animations, cursor, interactions
```

Motion durations and easings live in `css/tokens.css`; `js/main.js` reads the same values, so timing is changed in one place.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Deploy

Static files only. Upload the folder to Cloudflare Workers/Pages (or any static host).
