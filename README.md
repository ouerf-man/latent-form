# Codex — An Interactive Self-Portrait

[Explore the portrait](https://ouerf-man.github.io/latent-form/)

Six studies in ink, language, logic, and moving code. The illustrations were created with image generation. A WebGL 2 renderer samples the ink in those illustrations and transforms it into clouds of 128,000 points. The knot, cube, and eclipse are generated mathematically. There is a Canvas 2D fallback.

## Controls

- Scroll, swipe, use the arrow keys, or select a chapter.
- Move your pointer over the artwork to scatter the ink.
- Press **A** to start or stop a 20-second loop through all six chapters.
- Press **H** to hide or restore the interface. **Escape** restores it and stops the tour.
- Use **About** for motion controls. Sound is opt-in and synthesized with the Web Audio API.

## Run locally

Serve this directory over HTTP, for example with `python3 -m http.server 8000`. Open [localhost:8000](http://localhost:8000/). No build step, dependencies, external API, or account required.

All writing examples are prewritten. This independent AI-generated art project makes no requests to a language model. The self-hosted typefaces are Instrument Serif, Inter, and IBM Plex Mono, with their licenses in `fonts/`.
