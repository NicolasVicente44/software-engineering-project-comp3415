# GradPath

Course project for **COMP 3415: Software Engineering** at Lakehead University.

**Team:** Nicolas Vicente, Bao Kien Tran, Kris Stallard, Brice Stemmler

**Description:**
GradPath is a web app that helps university students plan the rest of their degree. Students enter their own courses, with credits, status, prerequisites and class times. GradPath then builds a term-by-term plan that schedules every course after its prerequisites and keeps each term under the student's credit limit. When a course is completed, failed or dropped, the plan is recalculated. Students can track their progress toward graduation, see their week on a calendar, export the plan to a calendar app and get email reminders before registration and drop deadlines. They can also export their course list as a CSV file to share with an academic advisor.

Because students enter their own course data, GradPath works for any school or program; there is no central course catalogue.

### Features

| Feature | User stories |
|---|---|
| Sign up, log in, password reset and email confirmation (Supabase Auth) | — |
| Add, edit and delete courses with credits, status, prerequisites and class days / times; course list with stats, search and filters | US-01, US-02 |
| Prerequisite rules with AND / OR groups, for example `COMP-1411 AND (MATH-1271 OR MATH-1281)`; missing courses and circular prerequisites are rejected; renaming or deleting a course updates the courses that depend on it | US-03, US-09 |
| Generate a term-by-term academic plan that respects prerequisite order, with an interactive prerequisite map | US-04 |
| Per-term credit limit; courses that don't fit move to the next term with room | US-06 |
| Saved plans that recalculate when a course is completed, failed or dropped, with "Moved" / "Retake" badges | US-05 |
| Email reminders before registration and drop deadlines, with an on / off setting | US-07 |
| Export the course list as a CSV file (name, code, credits, status, prerequisites) to share with an advisor; values are escaped against spreadsheet formula injection | US-08 (revised) |
| Calendar page with real term dates, a weekly view of the current term's classes, and `.ics` export for Google Calendar or Outlook | US-10 |
| Profile page: name, school, program, credit limit, credits to graduate, reminder setting, email and password changes; dashboard progress to graduation | US-11 |

The signed-in app uses a collapsible sidebar (a drawer on mobile) and full-width, responsive pages.

### Project Structure

```text
src/
  app/
    (app)/          signed-in pages sharing the sidebar layout: dashboard, courses, plan, calendar, profile
    auth/callback/  email-link handler (sign-up confirmation, password reset, email change)
    login/ signup/ forgot-password/ reset-password/
  components/       auth, courses, plan, profile, layout (sidebar, header) and shadcn/ui primitives
  lib/              server actions and logic: auth, courses, prerequisites, planner, calendar, settings, supabase clients
supabase/migrations/  database schema and row-level security
demo/seed-demo.sql    demo account data
tests/                Vitest tests, mirroring src/
docs/                 architecture diagram
```

### Documentation

- Architecture diagram: [`docs/architecture.png`](docs/architecture.png) (source: [`docs/architecture.drawio`](docs/architecture.drawio), open with [draw.io](https://app.diagrams.net))
- Demo data script: [`demo/seed-demo.sql`](demo/seed-demo.sql)

![GradPath system architecture](docs/architecture.png)

### How to Use GradPath

1. **Create an account.** Sign up with your email and password, then click the confirmation link in the email. Use **Forgot password** on the login page if you need to reset it.
2. **Set up your profile.** Open **Profile** from the sidebar and enter your name, school and program, your credit limit per term (for example 2.5) and the total credits you need to graduate. You can also turn deadline reminders on or off and change your email or password here.
3. **Add your courses.** Open **Courses** and click **Add Course**. For each course enter the name, code (for example `COMP-3415`), credits and status:
   - **Completed** or **In Progress** for courses you have finished or are taking now. You can add class days and times so they show on the calendar.
   - **Failed** or **Dropped** for courses you still need to take. These are the courses GradPath plans.
   - **Prerequisites** as a comma-separated list of course codes, for example `COMP-2412, MATH-1271`. Each prerequisite must already be in your course list, and circular prerequisites are rejected.

   Use the search box, filter tabs and sort menu to find courses. Click a course to edit or delete it; if other courses depend on it, GradPath lists them and asks you to confirm.
4. **Generate your plan.** Open **My Plan** and click **Generate Plan**. Each term card shows its courses and credits, and no term goes over your credit limit. Switch to the prerequisite map to see how your courses connect.
5. **Keep the plan up to date.** When you change a course's status (for example from In Progress to Completed, or to Failed), the saved plan is recalculated and My Plan shows which courses moved. If you change your credit limit, My Plan warns you that the plan is out of date; click **Regenerate Plan**.
6. **Check your calendar.** Open **Calendar** to see this term's weekly classes and the dates of each planned term. Click **Export (.ics)** and import the file into Google Calendar or Outlook.
7. **Share with your advisor.** On **Courses**, click **Export CSV** to download your course list (name, code, credits, status and prerequisites) and send it to your academic advisor.
8. **Track your progress.** The **Dashboard** shows how many credits you have completed out of the credits you need to graduate.

---

## Tech Stack & Setup

This repository is built with:
- **Next.js** (App Router) & **TypeScript**
- **Tailwind CSS** & **`shadcn/ui`** (official UI component library for this project)
- **Supabase** (`@supabase/ssr` for authentication & backend)
- **Vitest** & **React Testing Library** (unit & component testing)

### Prerequisites

- Node.js 20.9+ (Node.js 22 LTS recommended; Next.js 16 does not support Node 18)
- npm (or yarn / pnpm / bun)
- A [Supabase](https://supabase.com) project (the free tier is enough)

### Getting Started

1. Clone the repository and switch to the **`dev`** branch:
   ```bash
   git clone https://github.com/NicolasVicente44/software-engineering-project-comp3415.git
   cd software-engineering-project-comp3415
   git checkout dev
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env.local` from the template:
   ```bash
   cp .env.example .env.local
   ```
   Fill in the two values from your Supabase project (**Project Settings → API Keys**):
   - `NEXT_PUBLIC_SUPABASE_URL`: the project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the publishable key

   `.env.local` is git-ignored. Never commit real keys.

4. Set up the database. In the Supabase dashboard, open the **SQL Editor** and run every file in [`supabase/migrations/`](supabase/migrations/) in filename order (oldest first). They create the `student_courses` table (each student's courses, with prerequisites and class times) and the `student_settings` table (profile, planning settings and the saved plan), each with row-level security policies so students can only see and change their own data. Every migration is safe to run more than once.

5. Configure Supabase Auth redirects. Sign-up confirmation, password reset and email change links all return through `/auth/callback`. In **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** add `http://localhost:3000/auth/callback`

6. Run the development server:
   ```bash
   npm run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000) in your browser and sign up for an account.

### Demo Data (optional)

[`demo/seed-demo.sql`](demo/seed-demo.sql) fills one account with sample courses, a profile and settings:

1. Sign up a demo account in the app.
2. Put that account's email on the line marked `EMAIL` in the script.
3. Run the whole script in the Supabase SQL Editor.
4. Log in, open **My Plan** and click **Generate Plan** so a saved plan exists.

Running the script again resets that one account: it deletes that account's courses, profile, settings and saved plan, then re-inserts the sample data. No other account is touched.

### Available Scripts

- `npm run dev` - Starts the development server with Turbopack.
- `npm run build` - Creates an optimized production build.
- `npm run start` - Runs the production server after building.
- `npm run lint` - Runs ESLint to check for code quality and style issues.
- `npm test` - Runs the Vitest test suite once (`npm run test:watch` for watch mode).

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs `npm run lint`, `npm test` and `npm run build` on every pull request.

---

## Contributing & Git Flow

All team members must follow the Git Flow workflow below to keep the repository organized and ensure all changes are reviewed and tested before reaching production.

### Branch Structure (`main` vs. `dev`)

* **`main` (Production Deployment Branch)**:
  * `main` represents the live, deployed production version of the app.
  * **Never base feature branches off `main` and never open feature PRs directly into `main`.**
  * `main` is only updated by merging `dev` into `main` when a release or milestone is ready for deployment.
* **`dev` (Development Branch)**:
  * `dev` is the active development and integration branch where all ongoing work comes together.
  * **Always base your new branches off `dev`** (`git checkout dev && git pull origin dev`, then `git checkout -b feature/your-feature`).
  * **Always open your pull requests targeting `dev`**.
* **Working Branches**:
  * Created off `dev` for individual tasks. Never push directly to `main` or `dev`.

Use descriptive branch names following these conventions:

```text
feature/feature-name
fix/bug-name
docs/documentation-change
refactor/component-name
```

Examples:

```text
feature/syllabus-upload
feature/calendar-integration
fix/login-validation
docs/update-readme
```

### UI Components (`shadcn/ui`)

* **`shadcn/ui` MUST be used as the UI package** for all shared UI primitives and components (buttons, inputs, cards, dialogs, alerts, dropdowns, etc.) to keep the design consistent across the app.
* Existing primitives live in `src/components/ui/`.
* To add a new `shadcn/ui` component, run:
  ```bash
  npx shadcn@latest add <component-name>
  ```
* Do not install competing component libraries (e.g., Material UI, Chakra UI, Ant Design).

### Pull Requests

All changes to `dev` and `main` must go through a pull request.

* **All major changes MUST include accompanying tests** covering the new or modified behavior.
* **All major UI changes MUST include screenshots** (before/after or views of new screens/components) in the pull request description so everyone on the team can see what is happening.

Before merging a working branch into `dev`:

1. Pull the latest changes from `dev` (`git pull origin dev`) to ensure your branch is up to date.
2. Run `npm run lint`, `npm test`, and `npm run build` locally to verify everything passes.
3. Push your branch to GitHub (`git push -u origin <branch-name>`).
4. Open a pull request targeting **`dev`** (not `main`).
5. Clearly describe what was changed and why, and attach **screenshots** if the PR introduces or updates UI.
6. Ensure **tests** are included for any major feature or bug fix.
7. Have at least one other team member review and approve the pull request.
8. Resolve all review comments or discussions, then merge into `dev`.

When `dev` is stable and ready for deployment, open a release pull request from **`dev` $\rightarrow$ `main`**.

### Testing

Every change that adds or modifies a major feature **MUST** include tests covering it (Vitest + Testing Library, in the top-level `tests/` folder, mirroring the `src/` structure, e.g. `src/lib/auth/validation.ts` is tested by `tests/lib/auth/validation.test.ts`).

* New features need tests for their main behaviour, including error cases.
* Bug fixes should include a test that fails without the fix.
* All tests must pass (`npm test`) before you open or update a pull request. Do not merge with failing or skipped tests.
* Update existing tests when you change behaviour they cover.

### General Guidelines

* Base all new work off `dev` (`git checkout dev && git pull origin dev`).
* Use `shadcn/ui` (`src/components/ui/`) for UI components.
* Keep each branch focused on one feature, fix, or task whenever possible.
* Write clear and descriptive commit messages.
* Test your changes (`npm run build`, `npm run lint`, and `npm test`) before requesting a review.
* Include screenshots in PRs for all major UI changes.
* Review another team member's code before approving a pull request.
* Do not push directly to `dev` or `main`.
* Do not commit passwords, API keys, secrets, or sensitive `.env` files.

## Repository Workflow

```text
Checkout & Pull dev (Development Branch)
      ↓
Create Working Branch off dev (feature/*, fix/*, etc.)
      ↓
Make Changes (using shadcn/ui) + Write Tests
      ↓
Commit & Push Branch
      ↓
Open Pull Request → dev (include screenshots for UI changes)
      ↓
Code Review & Approval
      ↓
Merge into dev
      ↓
Release Pull Request (dev → main) for Production Deployment
```

Both `dev` and `main` are protected branches — `dev` is our active development branch, and `main` is strictly for production deployment.
