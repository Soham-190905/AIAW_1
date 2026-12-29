# Event portal design (MVP)

Static HTML design for the Event Management Portal: 16 screens, 105 states, three widths. It matches the MVP `SPEC.md`. If the two disagree, the SPEC wins.

## Open it

Open `index.html` in a browser. Pick a screen, a state and a width in the top bar. Log in as `organizer1@demo.test` or `participant1@demo.test` with any password of 8 or more characters. No install or internet connection is needed.

## What is here

| Path | What it is |
| --- | --- |
| `index.html` | Viewer for every screen and state, with its path in the app |
| `screens/` | One file per screen |
| `style-guide.html` | Colours, type and components |
| `accessibility.html` | Results for the acceptance checklist and accessibility |
| `css/tokens.css` | Colours, type sizes and spacing, for the MUI theme |
| `css/components.css`, `css/screens.css` | Components and page layouts |
| `js/data.js` | Sample data, and the rules for seats and status |
| `js/parts.js`, `js/states.js` | Shared markup, lists, dialogs and state switching |
| `js/registration.js` | The three registration steps |
| `assets/images/` | CC0 photos, with sources in `CREDITS.txt` |

## What the real app must add

- The CSV file for Export CSV
- Login sessions, role checks on every organizer page, and logout
- Search, filters and page number in the URL
- Storage that lasts beyond one browser tab
