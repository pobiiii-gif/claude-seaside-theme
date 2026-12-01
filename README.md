# Seaside Morning

A calm pixel-art seaside sunrise theme for the Claude desktop app (light mode): sand-beige surfaces, a sea-blue accent, and an animated backdrop with a low sun, drifting clouds, rolling waves and passing seagulls.

## Install

In Claude Code:

```
/plugin marketplace add pobiiii-gif/claude-seaside-theme
/plugin install seaside-morning@claude-seaside-theme
```

## Layout

- `.claude-plugin/marketplace.json` — the marketplace manifest
- `plugins/seaside-morning/` — the plugin
  - `hooks/register.tsx` — sets the theme and renders the backdrop
  - `hooks/scene.ts` — generated SVG scene (rebuild with `node tools/make-scene.mjs`)

## License

MIT. See [LICENSE](LICENSE).
