# Ravindra Singh Nagarkoti — Portfolio

Personal portfolio of **Ravindra Singh Nagarkoti**, a Software Developer at OnsiteGo (Bangalore) who builds full-stack web applications with React, Django, Docker and Nginx.

The site covers my experience, skills, selected projects (including a real-time hand gesture recognition system), education and contact details, presented as a single animated page.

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
