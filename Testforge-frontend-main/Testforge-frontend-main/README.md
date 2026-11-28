# TestForge — Frontend

A React + Vite frontend application for **TestForge** (Team 7), built to configure, execute, schedule, and monitor API tests alongside a Spring Boot backend.

## Features
- **Dashboard:** Real-time execution metrics (Total Tests, Passed, Failed, Success Rate) and recent activity feed.
- **Test Runner:** Configure and queue asynchronous HTTP API tests (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) with JSON query parameters and request bodies.
- **Reports:** Filterable and paginated test execution history with a detailed modal view for request/response inspection.
- **Background Tasks:** Live polling monitor for running test suites with progress bars and on-demand cache clearing.
- **Scheduled Tasks:** Configure automated background cache-clearing intervals.
- **Settings:** Manage workspace details and email selected test reports to teammates.

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended)
- **Spring Boot Backend** running on `http://localhost:8080`

### Installation & Development
```bash
npm install
npm run dev
```

### Production Build & Lint
```bash
npm run build
npm run lint
```

---

## Running Unit & Component Tests

This project uses **Jest** and **React Testing Library** to verify routing, form validation, state updates, and backend API integrations.

### Run All Test Suites
```bash
npm test
```

### Run Tests with Code Coverage
```bash
npm test -- --coverage
```

### Included Test Suites
- `src/App.test.jsx` — Sidebar branding, layout, and route navigation
- `src/Dashboard.test.jsx` — Metrics calculation, recent activity feed, and offline fallback
- `src/TestRunner.test.jsx` — Form validation, JSON parsing, query parameter building, and async queueing
- `src/Reports.test.jsx` — Report filtering, pagination, offline fallback, and report detail modal
- `src/BackgroundTasks.test.jsx` — Live task status badges, progress bars, polling, and cache clearing
- `src/ScheduledTasks.test.jsx` — Cache-clear interval controls, enable/pause toggle, and schedule persistence
- `src/Settings.test.jsx` — Workspace settings, report selection, and email delivery
