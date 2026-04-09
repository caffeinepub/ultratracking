# Design Brief — UltraTracking

## Purpose & Tone
Industrial-grade vehicle telematics dashboard. Mission-critical data for fleet admins and customers. Cold, precise, data-forward. Reference: Bloomberg terminal meets modern SaaS (Linear, Vercel). Dark backgrounds emphasize data signals. No playfulness—geometric precision and information hierarchy.

## Differentiation
Distinctive telematics color system. Cool grays + strategic accent colors for critical states (fuel warnings, ignition, theft alerts). Typography hierarchy via geometric sans-serif (display) + refined body font. Live-data zones with subtle borders and layered backgrounds.

## Color Palette

| Token | OKLCH | Purpose |
|-------|-------|---------|
| background | 0.11 0 0 | Very dark industrial night |
| foreground | 0.92 0 0 | High contrast text |
| card | 0.16 0 0 | Elevated data containers |
| primary | 0.75 0.08 260 | Cool cyan—confidence, precision |
| accent | 0.75 0.15 75 | Warm amber—fuel warnings |
| destructive | 0.65 0.18 25 | Orange-red—theft alerts, errors |
| chart-1 | 0.65 0.12 200 | Teal—engine running, secure |
| chart-2 | 0.75 0.15 75 | Amber—fuel level, warnings |
| chart-3 | 0.7 0.12 350 | Rose—RPM, critical metrics |
| border | 0.22 0 0 | Subtle grid lines, containers |

## Typography
- **Display:** Geist Mono (geometric, bold, precision)—headers, device IDs, critical labels
- **Body:** DM Sans (clean, readable, modern)—data tables, descriptions
- **Mono:** JetBrains Mono—sensor values, raw data, timestamps

## Structural Zones

| Zone | Treatment | Purpose |
|------|-----------|---------|
| Sidebar | bg-sidebar, border-r border-border | Navigation, dark theme anchor |
| Header | bg-card, border-b border-border | User menu, branding |
| Main Content | bg-background | Dashboard grid, content canvas |
| Data Cards | bg-card, border border-border, rounded-sm | Device metrics containers |
| Forms | bg-card, border border-input | Calibration editor, customer forms |
| Tables | data-table utility, alternating row tints | Telemetry logs, customer lists |
| Alerts | color-coded (accent/destructive) | Fuel thresholds, theft detection |

## Shape Language
- Border radius: minimal (0, 4px, 8px)—industrial precision
- Borders: sharp lines on key containers—data regions clearly demarcated
- Shadows: subtle elevation (xs)—no glow effects
- Spacing: compact grid (16px baseline), varies by zone density

## Component Patterns
- **Device Cards:** Grid layout, dual-column (left: fuel/ignition, right: engine hours/speed), monospace values
- **Data Tables:** Light grid lines, monospace text, alternating row backgrounds (muted/30), clickable rows on hover
- **Forms:** Dark inputs, primary ring on focus, labeled fields with secondary text
- **Indicators:** Color-coded state dots (green=running, amber=idle, red=alert), animated pulse on status changes
- **Buttons:** Primary (cyan), secondary (muted), destructive (orange-red), minimal padding

## Motion & Animation
- **Telemetry Pulse:** Subtle opacity fade (0.3s ease-in-out) on data refresh—indicates live update without jarring animation
- **State Transitions:** Smooth color shifts (0.3s) on ignition/engine status changes
- **Interactions:** Hover shadows, focus rings (primary color), no bounce or scale effects—precision over playfulness

## Signature Detail
Live-data pulse animation on telemetry refresh. Timestamp indicator shows last data sync. Fuel gauge animates smoothly on value changes. Ignition state transitions trigger brief color pulse without page flicker.

## Constraints
- No decorative gradients or glow effects—data clarity takes precedence
- High contrast ratios (AA+) for accessibility in industrial/fieldwork environments
- Monospace values for critical metrics (fuel, RPM, engine hours) ensure precision readability
- Minimal motion—purposeful, not decorative
