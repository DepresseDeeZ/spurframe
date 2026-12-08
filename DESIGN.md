# SPURFRAME Design System (`Kinetic Botanical Studio`)

Replaced previous boxed rectangular grid per user direction with a kinetic, sculptural design world synthesized from `gofundme.com/kind-50`, `pepiteboisson.ch`, and `aeski.vercel.app`.

## Palette Tokens (`src/app/globals.css`)
- **Deep Forest Obsidian (`#0A291C`) & Pine Deep (`#061B12`)**: Hero dome, rotary card showcase, Drop Zone capsule, curved footer.
- **Electric Lime (`#C8FA46` / Dark `#D2F763`)**: Hero display accent and primary radial-fill pill CTAs (`12.78:1` contrast on `#0A291C`).
- **Studio Ivory Canvas (`#FCFCFA`) & Soft Mist (`#F2F4F0`)**: Clean, airy primary light surfaces (`15.93:1` ink contrast with `#0D2419`).
- **Espresso Charcoal (`#1A1816`)**: Sticky Morph Studio showcase container.
- **Editorial Swatches (Fanned Tool Deck & Privacy Pillars)**:
  - Warm Coral (`#FF7864` / ink `#181513`)
  - Meadow Lime (`#86DC54` / ink `#0A291C`)
  - Deep Ocean Teal (`#146B74` / ivory `#FCFAF6`)
  - Electric Azure (`#1B66CA` / ivory `#FCFAF6`)
  - Soft Sky Mist (`#EAF0F6` / forest `#0D2419`)

## Typography (`src/app/layout.tsx`)
- **Display**: `Bricolage Grotesque` (`600`, `700`, `800`, `-0.025em` tracking).
- **UI & Prose**: `Manrope` (`400`, `500`, `600`, `700`).
- **Telemetry / Code**: `JetBrains Mono` with tabular numerals.

## Shape & Motion System
- Floating full-pill top navigation (`rounded-full`) + mobile bottom pill dock (no boxed sidebar).
- Sculptural `rounded-[2rem]` / `rounded-[2.4rem]` containers with subtle tilts (`±1deg`), leveling on hover, and curved SVG wave transitions between sections.
- Interactive `HeroWheel` (`clipPath` arc cards, cursor parallax, live `aeski` procedural ASCII canvas, zero static raster photos).
- Sticky `MorphDeckSlider` powered by GSAP `MorphSVGPlugin` and a scrubbable range slider.
- `CollageCarousel` featuring interactive Before/After split slider, live WCAG swatch switcher, and PDF fan spread slider.
- `RadialPill` cursor-origin radial hover-fill buttons and `SignalTrailCanvas` cursor toggle.
