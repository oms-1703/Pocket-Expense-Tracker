---
name: "Pocket"
description: "A calm, friendly, mobile-first design system for first-time expense tracking."
---

## Overview

Pocket is built for people tracking personal expenses for the very first time. Instead of dense charts or intimidating financial jargon, the interface uses generous whitespace, plain everyday labels, and a **dark charcoal-black and warm brown** palette paired with **warm cream cards and light input areas** so every number, button, and label is effortless to read.

The visual style blends **Minimalism** with **Tactile Cushion** surfaces: a subtle low-contrast background illustration of paper notes, coins, and receipts on deep charcoal-black (`#141210`), with high-contrast warm cream cards (`#FAF4EC`) and espresso-brown primary actions (`#6B3E20`).

## Colors

The palette pairs **Charcoal Black** (`#141210`) and **Warm Espresso Brown** (`#6B3E20` / `#362519`) backgrounds with **Warm Cream** (`#FAF4EC`) cards and **Warm Ivory** (`#FFFDF9`) input areas. Text on cream cards uses deep espresso (`#1E1610`), while text directly on the dark background uses warm cream (`#F6EFE6`).

```yaml
colors:
  accent: "#E3B887"
  cream-card: "#FAF4EC"
  on-cream-card: "#1E1610"
  on-cream-muted: "#574538"
  cream-input: "#FFFDF9"
  cream-border: "#DFD1BF"
  cream-hover: "#EFE5D8"
  brown-badge: "#EFE1CE"
  on-brown-badge: "#4A2C16"
  brown-primary: "#6B3E20"
  on-brown-primary: "#FAF4EC"
  brown-primary-hover: "#542F17"
  cream-error: "#A62626"
  warm-accent: "#E3B887"
  light:
    primary: "#6B3E20"
    on-primary: "#FAF4EC"
    primary-container: "#542F17"
    on-primary-container: "#FAF4EC"
    secondary: "#574538"
    on-secondary: "#FAF4EC"
    secondary-container: "#EFE1CE"
    on-secondary-container: "#4A2C16"
    tertiary: "#8C4A27"
    on-tertiary: "#FAF4EC"
    tertiary-container: "#F5DEC9"
    on-tertiary-container: "#3B1C0A"
    error: "#A62626"
    on-error: "#FAF4EC"
    error-container: "#FCE4E4"
    on-error-container: "#5C1111"
    background: "#FAF4EC"
    on-background: "#1E1610"
    surface: "#FAF4EC"
    surface-container-lowest: "#FFFDF9"
    surface-container-low: "#F3EBE0"
    surface-container: "#ECE2D5"
    surface-container-high: "#E4D8C8"
    surface-container-highest: "#DDD0BE"
    on-surface: "#1E1610"
    surface-variant: "#EFE1CE"
    on-surface-variant: "#574538"
    outline: "#7D6857"
    outline-variant: "#DFD1BF"
  dark:
    primary: "#7A4928"
    on-primary: "#FAF4EC"
    primary-container: "#5C341A"
    on-primary-container: "#FAF4EC"
    secondary: "#C8B6A2"
    on-secondary: "#1E1610"
    secondary-container: "#362519"
    on-secondary-container: "#F5E6D3"
    tertiary: "#E3B887"
    on-tertiary: "#2B1A0D"
    tertiary-container: "#4A301D"
    on-tertiary-container: "#F5E6D3"
    error: "#F28B82"
    on-error: "#3B0A06"
    error-container: "#6B1D17"
    on-error-container: "#FADAD6"
    background: "#141210"
    on-background: "#F6EFE6"
    surface: "#141210"
    surface-container-lowest: "#1C1815"
    surface-container-low: "#241E1A"
    surface-container: "#2D251F"
    surface-container-high: "#362C25"
    surface-container-highest: "#40342C"
    on-surface: "#F6EFE6"
    surface-variant: "#362519"
    on-surface-variant: "#D6C8B8"
    outline: "#9C8B7A"
    outline-variant: "#4A382B"
```

## Typography

A warm humanist pairing keeps things approachable and easy to scan on a phone. **Outfit** brings friendly geometric warmth to headings and buttons. **Commissioner** handles all body copy and helper text with open counters and high legibility. **Red Hat Mono** is used for demo verification codes and numeric entry.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Outfit"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Outfit"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "Red Hat Mono"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 4px
```

## Layout & Spacing

Mobile-first **Fluid Grid** with generous `24px` horizontal page margins, `20px` internal card padding, and `16px` vertical gaps between stacked elements. Built on a strict `4px` / `8px` grid so every touch target meets at least `48px` height.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 20px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

**Tonal layers** with soft ambient elevation. Primary action cards sit on `surface-container-lowest` (`#FFFFFF`) over a `surface` (`#F7FAF9`) canvas, using subtle `1px` `outline-variant` hairlines only on interactive inputs and unselected choice cards. No heavy drop shadows or glassmorphism.

## Shapes

**Tactile Cushion** geometry: generous `20px` (`lg`) corners on main cards and choice tiles, `16px` (`md`) corners on primary buttons and text inputs, and `9999px` (`full`) pills for step badges and demo code tags.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is gentle and reassuring. Button presses and card taps respond in `120ms` so the prototype feels responsive, while screen transitions and focus rings settle smoothly without bounce.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, plain-spoken, and encouraging—written for someone opening an expense tracker for the first time. Avoid financial jargon or technical terms like "authentication" or "tenant."
- **Capitalisation:** Sentence case everywhere (headings, buttons, labels) for a relaxed, conversational feel.
- **Button and action labels:** Clear, action-oriented plain phrases (`Send demo code`, `Verify & continue`, `Go back`).
- **Demo clarity:** Explicitly label the phone sign-in and 6-digit code as a prototype/demo so first-time users never hesitate or worry about entering real personal info.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
