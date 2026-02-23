# Job Notification Tracker (Python / Flask)

A Job Notification Tracker web application built with **Python** and **Flask** that shows the latest job postings in a clean, card-based UI.

Features:

- Fetches and normalizes jobs from the public **Remotive** jobs API (as a stand-in for LinkedIn / Naukri / Indeed, which do not provide simple open APIs).
- Grid of job cards showing:
  - Job Title
  - Company Name
  - Location
  - Salary (if available)
  - Job Type (Full-time / Part-time / Internship / Remote / Contract)
  - Posted Date
  - Short Job Description
  - **Apply Now** button linking to the original job.
- Search and filter options (location, experience, job type).
- Pagination for browsing results.
- Automatic daily refresh of job data using a background scheduler.

---

## 1. Project Structure

- `app.py` – Flask app, API endpoints, scheduler, and job fetching logic.
- `requirements.txt` – Python dependencies.
- `templates/index.html` – Main HTML page (Flask template).
- `static/styles.css` – Modern, responsive styling.
- `static/app.js` – Frontend logic: search, filters, pagination, and rendering job cards.

---

## 2. Prerequisites

- **Python** 3.10+ installed on your system.

Check version:

```bash
python --version
```

If `python` does not work on Windows, try:

```bash
py --version
```

---

## 3. Set Up and Run

Open PowerShell and run:

```powershell
cd c:\Users\LENOVO\job93

# (Optional but recommended) create a virtual environment
python -m venv venv
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the Flask app
python app.py
```

If `python` is not recognized, try using `py` instead:

```powershell
py -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
py app.py
```

You should see output similar to:

```text
 * Serving Flask app 'app'
 * Running on http://127.0.0.1:5000
```

Now open your browser and go to:

```text
http://127.0.0.1:5000
```

You will see:

- A header with the app name and **Last updated** timestamp.
- A search bar and filters (location, experience, job type).
- A responsive grid of job cards with **Apply Now** buttons.
- Pagination controls at the bottom.

---

## 4. How Job Fetching & Daily Updates Work

- On startup, `app.py` calls the Remotive API at `https://remotive.com/api/remote-jobs` and normalizes the results into a common format.
- A background scheduler (`APScheduler`) is configured to run **once per day at 01:00 UTC**:
  - It re-fetches jobs and replaces the in-memory list.
  - Only jobs from roughly the last 30 days are kept when the posted date can be parsed.
- If the external API call fails and no jobs have been loaded yet, the app falls back to a small static sample so the UI still works.

You can adjust the schedule in `setup_scheduler()` inside `app.py`.

---

## 5. API Endpoint (Frontend Usage)

The frontend (`static/app.js`) calls:

- `GET /api/jobs` with query parameters:
  - `search` – free text across job title, company, and location.
  - `location` – e.g. `Remote`, `India`, etc. (`All` means no filter).
  - `experience` – one of `All`, `Internship`, `Junior`, `Mid`, `Senior`.
  - `jobType` – one of `All`, `full`, `part`, `contract`, `freelance`, `intern` (matched against job type text).
  - `page` – page number (1-based).
  - `limit` – jobs per page (default 12).

The endpoint responds with:

- `jobs` – array of job objects for the current page.
- `meta` – information about the result set:
  - `total`
  - `page`
  - `totalPages`
  - `limit`
  - `lastUpdated` (ISO timestamp or `null`)

The UI updates pagination and the "Last updated" label based on this metadata.

---

## 6. Customization Ideas

- Replace Remotive with your own backend that aggregates from:
  - LinkedIn, Naukri, Indeed (via approved APIs or internal services).
  - Company-specific APIs or RSS feeds.
  - Internal databases.
- Persist jobs to a database (e.g. PostgreSQL, MySQL, SQLite) instead of keeping only an in-memory list.
- Add additional filters (skills, tech stack, remote-only, salary range, etc.).
- Implement infinite scroll instead of traditional pagination.

This Python/Flask implementation is intentionally simple so you can adapt it easily to your own environment and data sources.

# Job Notification Tracker

A simple Job Notification Tracker web application that displays the latest job postings in a clean, card-based UI.

The app:

- Fetches and normalizes jobs daily from a public jobs API (Remotive) as a stand-in for LinkedIn / Naukri / Indeed.
- Shows a grid of job cards with:
  - Job Title
  - Company Name
  - Location
  - Salary (if available)
  - Job Type (Full-time / Part-time / Internship / Remote / Contract)
  - Posted Date
  - Short Job Description
  - **Apply Now** button linking to the original job.
- Provides search and filter options (location, experience, job type) plus pagination.

> **Note**: Many providers like LinkedIn / Naukri / Indeed do not expose open, unauthenticated APIs suitable for direct demo use. This example uses the free [Remotive jobs API](https://remotive.com/api/remote-jobs) to fetch real jobs, but the code structure is ready to plug in other sources if you have proper API access.

---

## 1. Prerequisites

- **Node.js** (LTS recommended, e.g. 18.x or later)
- **npm** (comes with Node.js)

Check versions:

```bash
node -v
npm -v
```

---

## 2. Install Dependencies

From your project folder:

```bash
cd c:\Users\LENOVO\job93
npm install
```

This installs:

- `express` – HTTP server
- `node-cron` – for scheduling the daily job refresh
- `node-fetch` – for calling the external jobs API

---

## 3. Run the Application

From the same folder:

```bash
npm start
```

You should see a message like:

```text
Job Notification Tracker running at http://localhost:3000
```

Now open a browser and go to:

```text
http://localhost:3000
```

You’ll see:

- A header with the app title and **Last updated** timestamp.
- A search bar and filters for:
  - Location
  - Experience level
  - Job type
- A responsive grid of job cards with **Apply Now** buttons.
- Pagination controls at the bottom.

---

## 4. How Data Refresh Works

- On server **startup**, the app calls the Remotive API and normalizes results into a common job format stored in memory.
- A **cron job** runs **once per day at 01:00 server time** to refresh jobs:
  - Old data is replaced with a fresh snapshot.
  - Only recent/active jobs (roughly last 30 days) are kept when a valid posted date is available.
- If the external API is temporarily unavailable and there is no cached data yet, the server falls back to a small static sample so the UI still renders.

If you want to change the schedule, edit the `cron.schedule('0 1 * * *', ...)` line in `server.js`.

---

## 5. Search, Filters, and Pagination

The frontend (`public/app.js`) calls `/api/jobs` with query parameters:

- `search` – free text across job title, company, and location.
- `location` – filter by location (e.g. `Remote`, `India`, `United States`, etc.).
- `experience` – one of `All`, `Internship`, `Junior`, `Mid`, `Senior`.
- `jobType` – one of `All`, `full`, `part`, `contract`, `freelance`, `intern` (matched against the job type text).
- `page` – page number (1-based).
- `limit` – jobs per page (default 12).

The server responds with:

- `jobs` – current page of jobs.
- `meta` – `{ total, page, totalPages, limit, lastUpdated }`.

The UI:

- Debounces search input.
- Updates pagination buttons and text.
- Shows friendly **empty** and **loading** states.

---

## 6. Customization Ideas

- Replace the Remotive API with your own aggregator that pulls from:
  - LinkedIn (via approved APIs or internal data)
  - Naukri
  - Indeed
  - Custom company feeds / RSS / internal DB
- Persist jobs to a real database (e.g. PostgreSQL, MongoDB, SQLite) instead of in-memory storage.
- Add sorting options (e.g. by date, salary).
- Add more filters (skills, tech stack, remote-only, etc.).

This skeleton is intentionally simple so you can adapt it quickly to your own backend and data sources.

