---
name: Arena Draft
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#393939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#bccbb9'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#869585'
  outline-variant: '#3d4a3d'
  surface-tint: '#4ae176'
  primary: '#4be277'
  on-primary: '#003915'
  primary-container: '#22c55e'
  on-primary-container: '#004b1e'
  inverse-primary: '#006e2f'
  secondary: '#ffe083'
  on-secondary: '#3c2f00'
  secondary-container: '#eec200'
  on-secondary-container: '#645000'
  tertiary: '#c7c7c7'
  on-tertiary: '#2f3131'
  tertiary-container: '#abacac'
  on-tertiary-container: '#3e4041'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#6bff8f'
  primary-fixed-dim: '#4ae176'
  on-primary-fixed: '#002109'
  on-primary-fixed-variant: '#005321'
  secondary-fixed: '#ffe083'
  secondary-fixed-dim: '#eec200'
  on-secondary-fixed: '#231b00'
  on-secondary-fixed-variant: '#574500'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c7'
  on-tertiary-fixed: '#1a1c1c'
  on-tertiary-fixed-variant: '#454747'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  display-lg:
    fontFamily: Archivo Narrow
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Archivo Narrow
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Archivo Narrow
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  stat-label:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  stat-value:
    fontFamily: Archivo Narrow
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 22px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  margin: 20px
---

## Brand & Style
The brand personality is energetic, competitive, and prestigious. It captures the pre-match excitement of organizing a game, elevating a simple "team draw" into a professional tournament experience. The target audience consists of amateur athletes and community sports organizers who value efficiency and a high-quality aesthetic.

The design style is **Corporate Modern with a Sporty Edge**. It utilizes clean layouts and heavy whitespace (or "dark space") to maintain focus, while incorporating subtle high-end touches like gold accents to evoke the feeling of trophies and championships. The interface uses depth and layered cards to organize player data and team compositions clearly.

## Colors
The palette is dominated by a deep, dark environment to mimic the professional feel of modern sports broadcasting apps. 

- **Primary (Pitch Green):** A vibrant grass green used for primary actions, success states, and highlighting active players.
- **Secondary (Trophy Gold):** Reserved for "MVP" status, championship titles, and special premium features. It adds a layer of prestige.
- **Neutral (Midnight & Anthracite):** The background is a true dark neutral to reduce eye strain during evening games. Surfaces use a slightly lighter grey to create depth.
- **Status Colors:** Use standard red for "Player Unavailable" and blue for "Information/Stats".

## Typography
The typography system balances the aggressive, condensed nature of sports media with the high legibility required for managing lists of names and stats.

- **Headlines:** Use **Archivo Narrow**. Its condensed form allows for longer player names and team titles to fit within cards without losing impact.
- **Body & UI:** Use **Inter** for all functional text, settings, and descriptions. It provides a neutral, highly readable foundation.
- **Statistics:** Use **JetBrains Mono** for secondary data labels (like "Win Rate" or "Goals") to give a technical, precise feel. Pair this with Archivo Narrow for the numerical values to ensure they stand out.

## Layout & Spacing
The layout follows a **Fluid Grid** model designed specifically for one-handed mobile use. 

- **Grid:** A 4-column mobile grid with 20px side margins.
- **Vertical Rhythm:** Elements are spaced in multiples of 4px. Use 16px (md) for most component gaps.
- **Touch Targets:** All interactive elements (buttons, checkboxes) must maintain a minimum height of 48px to accommodate athletes using the app on the go.
- **Density:** Use "Comfortable" spacing for list views (players) and "Compact" spacing for data-heavy views (match history).

## Elevation & Depth
Depth is created through **Tonal Layers** and **Ambient Shadows**.

- **Level 0 (Background):** The deepest layer, uses the darkest neutral color (#121212).
- **Level 1 (Cards/Containers):** Raised surfaces (#1E1E1E) with a very subtle 1px border (#333333) to define edges against the background.
- **Shadows:** Use a soft, large-radius shadow for floating buttons and active cards. The shadow should be tinted with a hint of the primary green (0, 0, 0, 0.4 opacity) to make elements feel like they are hovering over a digital pitch.
- **Active State:** When a player is selected or a team is drawn, use a 2px outer glow of the Primary Green to indicate focus.

## Shapes
The shape language is **Rounded**, balancing modern tech with the organic feel of a sports field.

- **Standard Elements:** Buttons and input fields use a 0.5rem (8px) radius.
- **Cards:** Use a 1rem (16px) radius for large player cards and team containers to make them feel friendly and tactile.
- **Selection Indicators:** Use circular (pill-shaped) avatars for players.
- **Iconography:** Icons should feature rounded terminals and consistent 2px stroke weights.

## Components
- **Primary Button:** High-contrast Pitch Green background with black text. Use uppercase Archivo Narrow for the label to create a "Call to Action" feel.
- **Player Card:** A Level 1 surface containing a circular avatar, player name in Headline-sm, and key stats in the Stat-label/Stat-value style. Include a drag handle for manual team adjustments.
- **Team Header:** A full-width banner with a subtle gradient (Surface to Pitch Green) and the Team Name in Display-lg.
- **Stat Chips:** Small, semi-transparent gold or green pill-shaped indicators used to show "Top Scorer" or "Captain" status.
- **Input Fields:** Darker than the surface color with a 1px bottom border that turns Primary Green on focus.
- **Draw Button (FAB):** A floating action button, large and circular, colored in Pitch Green with a "Shuffle/Refresh" icon, positioned at the bottom right for easy access.