# Design system
## 6. UI/UX requirements

Pico should feel like a thoughtfully designed, premium financial software product that remains approachable for beginners.

Design principles:

- Minimalist and modern.
- Strong visual hierarchy.
- Generous but intentional whitespace.
- Clear, readable typography.
- Consistent spacing.
- Responsive layouts.
- Accessible interactions.
- Beginner-friendly presentation of financial information.
- Subtle animations and transitions.
- Meaningful loading, empty, success, and error states.
- Avoid unnecessary visual clutter.
- Avoid excessive gradients.
- Avoid glassmorphism.
- Avoid excessive shadows.
- Avoid generic AI-generated dashboard aesthetics.
- Avoid excessive use of cards, badges, and decorative elements.

Use a shared component system across all pages.

The final logo, branding, and typography will be discussed later. Use a simple provisional lowercase "pico." wordmark and Inter typography for now.

## 7. Three-theme design system

Pico must support three selectable themes from the beginning.

Do not create three separate implementations of each page.

Implement themes using semantic CSS variables, Tailwind CSS integration, and a centralized React theme provider.

### Theme A: Midnight

Personality: Sleek, modern, focused, professional.

- Background: #09090B
- Surface: #18181B
- Accent: #10B981
- Foreground: #FAFAFA
- Muted foreground: #A1A1AA
- Border: #27272A
- Border radius: 8px
- Subtle borders and minimal shadows

### Theme C: Sage

Personality: Calm, friendly, welcoming, educational.

- Background: #F6F7F2
- Surface: #FFFFFF
- Accent: #52796F
- Foreground: #24352B
- Muted foreground: #68776D
- Border: #DDE5DA
- Border radius: 16px
- Soft shadows and comfortable spacing

### Theme E: Editorial

Personality: Sophisticated, elegant, refined.

- Background: #F8F7F4
- Surface: #FFFFFF
- Accent: #365C45
- Foreground: #171717
- Muted foreground: #737373
- Border: #E5E2DC
- Border radius: 4px
- Strong typography and minimal decoration

These names and palettes are provisional.

### Theme implementation requirements

- Use semantic design tokens.
- Integrate tokens with shadcn/ui.
- Support chart colors, typography, borders, shadows, and spacing.
- Use accessible color combinations and verify text contrast.
- Implement ThemeProvider.
- Implement useTheme hook.
- Implement ThemePicker.
- Implement ThemePreview.
- Implement ThemeSwitcher.
- Apply theme changes immediately.
- Persist guest preferences in localStorage.
- Persist authenticated user preferences in PostgreSQL.
- Synchronize the saved preference when users log in.
- Prevent unnecessary theme flashing during initial page load.
- Ensure all pages work correctly with every theme.
- Do not hardcode theme-specific colors inside feature components.

Use Midnight as the provisional default until the final branding discussion.


The token source is frontend/src/styles.css. Secondary text mixes the provisional muted token with foreground for contrast. Browser tests check primary, secondary and body text against both surfaces plus button text against primary.

Theme selection lives exclusively in Settings > Appearance after authentication. Both headers omit the picker. Guests see the last saved browser theme or their browser preference on first visit (Midnight for dark, Sage for light).


Login alone uses a theme-colored canvas mesh that stays still when reduced motion is enabled. Use PicoLoader for data loading and compact progress. The signed-in wordmark links home to the dashboard. Desktop sidebar collapse persists locally. Mobile uses the menu.

Below 640px the login mesh uses fewer rows and broader waves. Stock period changes morph the line and fill over 560ms using screen coordinates. Hover readouts pause during the transition so only actual prices are inspectable. Reduced motion switches periods immediately.

Ask Pico keeps the composer and suggested questions above an independently scrollable conversation. New replies appear at the top without expanding the page or shifting watchlist insights.

Watchlist shows five symbols per page. Watchlist insights ranks the full list by absolute daily change before showing three per page. Page controls appear only for multiple pages. Questions and monitoring use all watched symbols.

Notifications shows the latest 50 records in groups of five, newest first. The bell counts unread notifications across all available pages.

Portfolio details show cash and net deposits separately from profit. Dated prices and the feed label appear alongside holdings. Allocation includes cash. Unpriced holdings retain their cost basis and suppress incomplete totals. Transaction history shows ten records per page.

Holdings share headings on desktop and show per-field labels on small screens. Value history supports mouse, keyboard and touch selection. The allocation ring and bars use matching theme colors and text percentages. Transaction amounts align independently of row actions. Both editing and deletion require confirmation.

New portfolio opens a centered modal with focus on the name field. Transactions suggest held symbols on focus and search the existing Markets directory by name, ticker or alias after a brief typing pause. Select a suggestion by click or with the arrow keys and Enter. The browser tab uses the compact lowercase p and emerald dot.

The transparent tab icon follows browser color preference with a near-black or off-white p and an emerald dot. The web manifest uses a separate dark rounded tile.

Circled question marks beside financial terms preview explanations on hover. Click or tap to keep one open. Escape or an outside click dismisses it.

Settings uses section navigation on desktop and a section selector on smaller screens. Theme choices save immediately. Other preferences use explicit saves. Advanced mode hides financial term help.

Settings opens from the top-bar profile menu on desktop and mobile. Interface language and regional formatting save separately. The English interface is the fallback for untranslated messages and provider data.
