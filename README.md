# Daylist

A calm, matte editorial to-do list web app for organizing tasks, custom categories, due dates, priorities, and weekly progress—saved directly in your browser using `localStorage`.

## Features

- **Task management (CRUD):** Quickly add tasks with optional notes, categories, priorities (`None`, `Low`, `Medium`, `High`), and due dates; edit inline; mark complete; delete with undo toast; and clear completed tasks.
- **Custom categories:** Create categories from the sidebar (`New category`) or inline inside the task composer and editor (`+ Add new category...`), rename or delete categories, and safely move tasks when removing one.
- **Smart views & filtering:** Switch between **All Tasks**, **Today**, **Upcoming**, **Completed**, and custom categories. Filter by status or priority, sort manually (drag-and-drop), by due date, priority, or newest first, and search instantly.
- **Insights & charts:** View completed tasks over the last 7 days, upcoming 7-day workload, active vs. completed tasks by category, and priority distribution.
- **Themes:** Switch between three non-glassmorphic matte themes (**Paper**, **Swiss**, and **Night**), saved automatically.
- **Local persistence & backups:** All tasks, categories, and theme preferences stay in your browser's `localStorage`. Export or import your data as JSON anytime.
- **Keyboard shortcuts:**
  - `N` — Focus the new task input
  - `/` — Focus the search bar
  - `Shift + Enter` — Open task details while typing
  - `Ctrl/Cmd + Enter` — Save while editing notes
  - `Escape` — Cancel inline edit or close panels

## Tech Stack

- React 19 & TypeScript
- Vite 8
- Tailwind CSS v4
- Recharts (for Insights charts)
- Lucide React (icons)
- Browser `localStorage` (no backend or external database required)

## Getting Started

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

### Available Scripts

- `npm run dev` — Start the development server on port 3000
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)

## Environment Variables & Privacy

Daylist runs 100% client-side and does not require any API keys, billing credentials, or `VITE_*` secrets. All task data is stored locally in your browser. `.env` and `.env.*` files are excluded from version control in `.gitignore` (only `.env.example` is tracked).

## License

This project is licensed under the [MIT License](LICENSE).
