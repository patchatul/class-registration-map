# USF Class Registration Map

![USF Class Map: course search and plan on the left, Tuesday's classes as numbered red dots on the campus map with green and red walking routes, and the day route and week schedule below](/class-registration-map/docs/screenshot.png)

A responsive web app that helps **USF Tampa** students plan a semester schedule by seeing **where** their classes meet, **how far they have to walk** between them, and how they can manage schedule and plan for class registration.

Search a course, pick a section, and the app places each class building on a campus map as a numbered red dot, draws the walking route between back-to-back classes like a GPS, and warns you when the break between classes is shorter than the walk.

> Personal planning tool. It only **reads** public class data; you still register in OASIS. Not affiliated with or endorsed by the University of South Florida.

Live: https://class-registration-map.vercel.app/

**Note: suggest to clone the repo for personal use to get full USF Course List - [Quick start](#quick-start). Currently, the website only allows manual inputs.**

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [How to use it](#how-to-use-it)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [API (dev server)](#api-dev-server)
- [Data model](#data-model)
- [Scripts](#scripts)
- [Deploy to Vercel](#deploy-to-vercel)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Credits](#credits)

---

## Features

### Add classes
- **Course search as you type.** Type `cda 3` and see matching courses with full names (`CDA 3103 · Computer Organization`). Use the mouse or ↑ ↓ Enter.
- **Sections pulled automatically** from USF's class search for the upcoming semester (currently **Spring 2027**), **Tampa campus + online only**.
  - One section → filled in automatically.
  - Several sections → pick one from a list showing section, CRN, instructor, rooms and times.
  - Sections that **overlap a class already in your plan** are flagged before you add them.
  - Type a section too (`CDA 4205 001`) and it's preselected.
- **Manual entry** when a course isn't found: course, building + room (with building-code autocomplete), days, times, and an **Online** option (with or without set meeting times).

### See your day on the map
- **Large campus map** (OpenStreetMap) with **day tabs** (M–F). A dot under a tab means you have classes that day.
- **Numbered red dots** on each class building, in class order.
- **GPS-style walking routes** along campus paths between back-to-back classes, with **minutes and miles**.
  - **Green** route: enough time. **Red** route: the break is shorter than the walk, or the classes overlap.
  - Dashed line: straight-line estimate, used when the routing service can't be reached.
- **Day route** list under the map: each stop, then the walk to the next one (`6 min walk · 0.26 mi · 15 min gap`).

### See your whole plan
- **Week schedule** grid (Mon–Fri) with each class in its own **color**. Click a day header to show that day on the map.
- **Plan stats:** classes, credits, walking minutes per week, and **issues** (time conflicts + walks that don't fit).
- **Class list** with color bars, course names, meetings, CRNs and conflict badges.
- **Click any class** (list, route, week grid or map) to highlight it everywhere.
- Online and TBA classes appear in the list and under the week grid, never on the map.

### Plans
- Several **plans** as tabs in the top bar: add, **double-click to rename**, delete.
- **Saved automatically** in your browser (shown next to *Save PDF*).
- **Save PDF** looks like the app: landscape pages with the color week schedule, one page per day with the map (red dots + routes) next to that day's route, and the plan stats with every class card.

### Responsive
- Desktop: search and plan on the left, map and schedule on the right.
- Phone: search → map → day route → week → plan, stacked in one column.

---

## Tech stack

### Frontend

| Area | Technology | Version | Used for |
| --- | --- | --- | --- |
| UI framework | [React](https://react.dev/) | 19.2 | Components and state |
| Language | [TypeScript](https://www.typescriptlang.org/) | 5.9 | Types shared by the app and the API proxy |
| Build tool / dev server | [Vite](https://vite.dev/) | 7.2 | Dev server, hot reload, production build, hosts the `/api` proxy |
| Styling | [Tailwind CSS](https://tailwindcss.com/) | 4.1 | Utility classes, USF theme colors |
| UI components | [shadcn/ui](https://ui.shadcn.com/) (Radix Slot, class-variance-authority, clsx, tailwind-merge) | – | Button and Card |
| Icons | [lucide-react](https://lucide.dev/) | 0.562 | Icons |
| Map | [Leaflet](https://leafletjs.com/) + [react-leaflet](https://react-leaflet.js.org/) | 1.9 / 5.0 | Campus map, red dots, route lines |
| PDF | [jsPDF](https://github.com/parallax/jsPDF) + [html-to-image](https://github.com/bubkoo/html-to-image) | 4.2 / 1.11 | Save PDF: pictures of the app placed on PDF pages, built in the browser |
| Storage | Browser `localStorage` | – | Plans and cached walking routes |

### Backend (API proxy)

| Area | Technology | Used for |
| --- | --- | --- |
| Runtime | Node.js 20+ (built-in `fetch`) | Vite dev/preview server locally, Vercel serverless functions when deployed |
| Server code | `server/banner.ts` (Vite middleware) + `api/*.ts` (Vercel functions) | `/api/term`, `/api/courses`, `/api/sections` |
| Caching | In-memory cache with time limits | Fewer requests to USF |

### Data and external services

| Service | Used for | Key needed |
| --- | --- | --- |
| USF Banner 9 class search (public, read-only) | Terms, courses, course titles, sections | No |
| [OpenStreetMap](https://www.openstreetmap.org/) tiles | Base map | No (attribution shown) |
| OpenStreetMap data via Overpass API | One-time build of `buildings.json` (140 Tampa buildings) | No |
| [OSRM](https://project-osrm.org/) foot router at routing.openstreetmap.de | Shortest walking path, distance | No |

### Tooling

| Tool | Version | Used for |
| --- | --- | --- |
| [ESLint](https://eslint.org/) + typescript-eslint, react-hooks, react-refresh plugins | 9.39 | Linting |
| `tsc -b` | 5.9 | Type-checking during `npm run build` |
| npm | – | Packages and scripts |

---

## Quick start

**Requirements:** [Node.js](https://nodejs.org/) 20 or newer (tested on 22) and npm.

```bash
git clone https://github.com/patchatul/class-registration-map.git
cd class-registration-map/class-registration-map
npm install
npm run dev
```

Open **http://localhost:5173**.

> Course search needs the dev server (`npm run dev`) or preview server (`npm run preview`), because the USF data is fetched through a small server-side proxy that runs inside Vite. See [How it works](#how-it-works).

---

## How to use it

1. **Search a course** in *Add a class*, e.g. `CDA 3103` or just `cda 3`.
2. **Pick a section** if there's more than one. Check for a red *Conflicts with …* note, then click **Add section 00X**.
3. **Pick a day** on the map (M–F) to see that day's buildings and walking routes.
4. **Read the day route** under the map. Red lines and red text mean you won't make it in time.
5. **Compare plans:** make *Plan B* in the top bar, add different sections, and compare walking minutes and issues.
6. **Save PDF** to keep a copy or to have CRNs ready for registration in OASIS.

Can't find a course? Click **Can't find it? Enter details manually**, type the building code (`CMC 141`), choose days and times, or tick **Online**.

---

## How it works

```
Browser (React + Vite)
 ├─ /api/*  ──────────────►  Vite server plugin (server/banner.ts)  ──►  USF Banner 9 class search
 ├─ walking routes  ──────►  routing.openstreetmap.de (OSRM, foot profile)
 ├─ map tiles  ───────────►  tile.openstreetmap.org
 └─ buildings.json (static, 140 Tampa buildings)
```

### Class data: USF Banner 9
USF's registration site (`studentssb9.it.usf.edu/StudentRegistrationSsb`) has a public, read-only class search that returns JSON without a student login. Browsers can't call it directly (no CORS, and the selected term is kept in a session cookie), so `server/banner.ts` runs inside the Vite dev/preview server and:

- finds the **upcoming term** (newest term not marked *View Only*);
- suggests course codes (`get_subjectcoursecombo`) and adds **course titles** (one lookup per subject);
- loads **sections** for a course and keeps only **Tampa** sections and **online** sections run by Tampa;
- converts Banner meeting times into in-person, online or TBA meetings;
- keeps one Banner session, sends **one request at a time**, and **caches** results (sections 15 min, titles and term 6 h) to keep load on USF low.

### Buildings
`src/data/buildings.json` holds 140 USF Tampa buildings (code, name, lat/lng). OpenStreetMap tags USF buildings with their Banner code (`short_name`, e.g. `CWY`, `ENB`, `BSN`), so they match the building codes in class data directly.

### Walking routes
- From the center of one building to the center of the next. No entrances, floors or rooms.
- **Shortest walking path** from the free OSRM foot router on OpenStreetMap data, requested only for the building pairs your plan uses.
- **Minutes** = miles ÷ 3 mph, rounded up.
- Each route is **cached in localStorage**, so a pair is fetched only once.
- If the router can't be reached, the app uses a straight-line estimate × 1.3 (dashed line) and retries on the next visit.

### Storage
Plans live in `localStorage` (`usf-class-map:plans:v1`); walking routes in `usf-class-map:walks:v1`. Nothing is sent to any server of ours. There are no accounts.

---

## Project structure

```
class-registration-map/
├─ api/                  Vercel serverless functions (term, courses, sections)
├─ server/
│  └─ banner.ts           USF Banner client + /api handler (used by Vite and Vercel)
├─ src/
│  ├─ App.tsx             Layout, plan state, walks for the week
│  ├─ Header.tsx          Top bar: plan tabs, auto-save status, Save PDF
│  ├─ ClassForm.tsx       Course search, section lookup, manual entry
│  ├─ SectionPicker.tsx   Section list with conflict check
│  ├─ PlanSummary.tsx     Stats: classes, credits, walking, issues
│  ├─ ClassList.tsx       Classes in the plan
│  ├─ MeetingLine.tsx     One meeting: where + when
│  ├─ MapView.tsx         Leaflet map, red dots, routes, day tabs, legend
│  ├─ DayItinerary.tsx    Day route with walks between classes
│  ├─ WeekGrid.tsx        Mon–Fri schedule grid
│  ├─ types.ts            Shared types (also used by the server)
│  ├─ data/buildings.json USF Tampa buildings from OpenStreetMap
│  ├─ lib/
│  │  ├─ api.ts           Client calls to /api/*
│  │  ├─ buildings.ts     Building lookup, "CMC 141" parsing
│  │  ├─ schedule.ts      Days, times, stops, legs, conflict detection
│  │  ├─ walk.ts          Walking routes (OSRM + cache + fallback)
│  │  ├─ useWalks.ts      React hook that loads routes for a plan
│  │  ├─ colors.ts        Class color palette
│  │  ├─ storage.ts       localStorage load/save
│  │  ├─ snapshot.ts      Takes pictures of app sections for the PDF
│  │  └─ pdf.ts           Lays the pictures out on PDF pages (jsPDF)
│  ├─ components/ui/      shadcn/ui Button, Card
│  └─ index.css           Tailwind, USF theme colors, map pin styles
├─ vite.config.ts         Registers the /api middleware for dev/preview
└─ vercel.json            Vercel build settings
```

See [Tech stack](#tech-stack) for libraries and versions.

---

## API (dev server)

All endpoints are `GET` and return JSON. Errors return `502` with `{ "error": "…" }`.

| Endpoint | Example | Returns |
| --- | --- | --- |
| `/api/term` | `/api/term` | `{ "code": "202701", "description": "Spring 2027" }` |
| `/api/courses?q=` | `/api/courses?q=cda3` | `[{ "code": "CDA3103", "label": "CDA 3103", "title": "Computer Organization" }, …]` |
| `/api/sections?course=` | `/api/sections?course=CDA4205` | `[{ "crn", "course", "section", "title", "instructor", "credits", "online", "method", "meetings": [...] }, …]` |

`q` needs at least 3 characters (subject letters). `course` is a code like `CDA4205` or `CDA 4205L`.

---

## Data model

```ts
type Day = "M" | "T" | "W" | "TH" | "F";

type Meeting =
  | { mode: "in-person"; days: Day[]; start: string; end: string; buildingCode: string; room: string }
  | { mode: "online"; days: Day[]; start?: string; end?: string }   // no days/times = no set time
  | { mode: "tba"; days: Day[]; start?: string; end?: string };     // room or time not set yet

interface ClassItem {
  id: string;
  course: string;      // "CDA 4205"
  section?: string;    // "001"
  crn?: string;
  title?: string;      // "Computer Architecture"
  credits?: number;
  meetings: Meeting[]; // a section can meet in more than one building
  source: "manual" | "banner";
  color?: number;      // palette index
}

interface Plan { id: string; name: string; term: string; classes: ClassItem[] }
```

Times are 24-hour `"HH:MM"` strings.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server with the `/api` proxy at http://localhost:5173 |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built app (the `/api` proxy works here too) |
| `npm run lint` | Run ESLint |

---

## Deploy to Vercel

The app is ready for [Vercel](https://vercel.com/): the React app is built as static files, and the three `/api` routes run as Vercel serverless functions (`api/term.ts`, `api/courses.ts`, `api/sections.ts`). They use the same code as the dev server (`server/banner.ts`), so nothing else changes.

1. Push the code to GitHub.
2. In Vercel, click **Add New → Project** and import `class-registration-map`.
3. Set **Root Directory** to `class-registration-map` (the app lives in that subfolder of the repo).
4. Leave the rest as detected: framework **Vite**, build command `npm run build`, output `dist` (also set in `vercel.json`).
5. Click **Deploy**. No environment variables or API keys are needed.

Or from the command line, inside the app folder:

```bash
npm i -g vercel
vercel        # first time: log in and link the project, creates a preview URL
vercel --prod # deploy to production
```

**How the API behaves on Vercel**

- Each function keeps its own short-lived cache and Banner session while it stays warm; a cold start simply opens a new session.
- Responses carry `Cache-Control: s-maxage` headers (term 6 h, course list 1 h, sections 15 min), so Vercel's CDN answers repeat searches without calling USF.
- `maxDuration` is 30 s in `vercel.json`, enough for a slow Banner reply.

---

## Known limitations

- **Course search needs a server.** It works with `npm run dev`, `npm run preview` and on Vercel (serverless functions in `api/`). A plain static host (GitHub Pages, etc.) has no `/api`, so only manual entry works there.
- **USF could block cloud servers.** Class search on Vercel calls USF from Vercel's data center. If USF ever blocks those requests, search falls back to manual entry.
- **Seat counts are not shown.** Banner's seat numbers in public search weren't reliable.
- **Walking is building center to building center.** It ignores entrances, floors and elevators, so real times can be a few minutes longer.
- **Public routing service.** routing.openstreetmap.de is a free community server. It's fine for personal use but may be slow or unavailable at times (the app falls back to estimates).
- **Buildings not in OpenStreetMap** don't appear on the map. The class list marks them *not on map*.
- **USF may change Banner.** If class search stops working, only `server/banner.ts` needs updating, and manual entry keeps working meanwhile.
- **Plans are per browser.** Clearing site data removes them. Save a PDF to keep a copy.
- Weekend classes are not shown on the map or grid.
- **Save PDF switches the map through each day** while it takes pictures (a few seconds), and needs the map tiles to load, so it needs an internet connection.

---

## Roadmap

- [x] Host the `/api` proxy so the app works when deployed (Vercel functions).
- [ ] Phone polish: bottom sheet for the class list, larger touch targets, testing on iPhone and Android.
- [ ] Choose a different term (e.g. Summer / Fall) when registration opens.
- [ ] "Fit check" while picking a section: show the extra walking each section would add.

---

## Credits

- Class data: USF Banner 9 public class search (read-only).
- Map data and building locations: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Walking routes: [OSRM](https://project-osrm.org/) via [routing.openstreetmap.de](https://routing.openstreetmap.de/) (FOSSGIS).
- UI: [shadcn/ui](https://ui.shadcn.com/), [lucide](https://lucide.dev/) icons, [Leaflet](https://leafletjs.com/).

This project is for personal use, not an official USF product.
