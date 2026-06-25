# Match showcase colors to the actual app

The showcase currently uses an investor-demo palette (deep green `#09423A` + gold `#C9B271` + ivory `#F4F3EE`). The real app uses **deep aubergine + dusty rose on warm off-white** (defined in `src/index.css` under `:root`).

This plan rewrites the showcase color tokens so every showcase page automatically inherits the app's brand — no per-component edits needed.

## Change

Update the `.showcase-root` block in `src/index.css` so its CSS variables resolve to the app's brand palette:

| Showcase token | Old value | New value (from app) |
|---|---|---|
| `--sc-primary` | `#09423A` (green) | aubergine `hsl(276 52% 22%)` ≈ `#3B1F4D` |
| `--sc-primary-700` | `#062f29` | darker aubergine `hsl(276 52% 15%)` |
| `--sc-primary-50` | `#e7eeec` | aubergine tint `hsl(276 30% 95%)` |
| `--sc-gold` | `#C9B271` | dusty rose (app secondary) `hsl(8 45% 70%)` ≈ `#D89789` |
| `--sc-gold-soft` | `#ece3c6` | rose tint `hsl(8 50% 92%)` |
| `--sc-ivory` | `#F4F3EE` | warm off-white `hsl(30 33% 97%)` |
| `--sc-ink` | `#0f1f1c` | foreground `hsl(276 30% 15%)` |
| `--sc-muted` | `#6b766f` | `hsl(276 12% 42%)` |
| `--sc-line` | `#e6e2d6` | `hsl(276 15% 88%)` |
| `--sc-card` | `#ffffff` | `#ffffff` (keep) |
| `--sc-success` | `#2f9e6b` | `hsl(142 45% 42%)` |
| `--sc-warning` | `#d18e2c` | `hsl(35 92% 45%)` |
| `--sc-danger` | `#c14a3a` | `hsl(4 74% 52%)` |

Body font stays the same.

## Why this is enough

All showcase components (`KpiCard`, `InsightCard`, `StatusPill`, `BreakdownCard`, `AiMessageStrip`, sidebars, landing, Insights gradients, etc.) already pull from `var(--sc-*)`. Swapping the variables re-skins the whole `/showcase` surface in one edit. Hard-coded gradients that reference the old green (`#09423A → #0c5a4e` in `AiMessageStrip` and `KpiCard` accent="green") will be updated to use aubergine equivalents so gradients still feel on-brand.

## Files touched

- `src/index.css` — rewrite `.showcase-root` variable block
- `src/showcase/components/AiMessageStrip.tsx` — update hardcoded green gradient to aubergine
- `src/showcase/components/KpiCard.tsx` — same gradient swap for `accent="green"`

## Out of scope

- App-side (non-showcase) styles
- Logo, copy, layout
- Landing page imagery
