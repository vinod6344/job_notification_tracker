from datetime import datetime, timedelta, timezone
import atexit

import requests
from apscheduler.schedulers.background import BackgroundScheduler
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

REMOTE_JOBS_API = "https://remotive.com/api/remote-jobs"

# In-memory storage
jobs = []
last_updated = None


def strip_html(text: str) -> str:
  if not text:
    return ""
  import re

  cleaned = re.sub(r"<[^>]+>", " ", text)
  cleaned = re.sub(r"\s+", " ", cleaned)
  return cleaned.strip()


def derive_experience_level(title: str, description: str) -> str:
  text = f"{title or ''} {description or ''}".lower()
  if "intern" in text:
    return "Internship"
  if "junior" in text:
    return "Junior"
  if "senior" in text or "lead" in text or "principal" in text:
    return "Senior"
  return "Mid"


def normalize_job(remotive_job: dict) -> dict:
  title = remotive_job.get("title", "") or ""
  raw_description = remotive_job.get("description", "") or ""
  description = strip_html(raw_description)
  experience_level = derive_experience_level(title, description)

  return {
    "id": remotive_job.get("id"),
    "title": title,
    "company": remotive_job.get("company_name") or "Unknown company",
    "location": remotive_job.get("candidate_required_location") or "Remote",
    "salary": remotive_job.get("salary") or None,
    "jobType": remotive_job.get("job_type") or "Full-time",
    "postedDate": remotive_job.get("publication_date") or None,
    "description": (description[:297] + "...") if len(description) > 300 else description,
    "experienceLevel": experience_level,
    "applyUrl": remotive_job.get("url"),
    "source": "Remotive",
  }


def fetch_jobs_from_sources() -> None:
  """Fetch jobs from external APIs and refresh in-memory list."""
  global jobs, last_updated

  try:
    print("Fetching jobs from external sources...")
    response = requests.get(REMOTE_JOBS_API, timeout=15)
    response.raise_for_status()
    data = response.json()
    remotive_jobs = data.get("jobs", []) or []

    normalized = [normalize_job(j) for j in remotive_jobs]

    # Keep only jobs roughly from the last 30 days, when date is parsable
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=30)
    filtered: list[dict] = []

    for job in normalized:
      posted = job.get("postedDate")
      if not posted:
        filtered.append(job)
        continue
      try:
        # Remotive typically uses ISO-like strings without timezone
        dt = datetime.fromisoformat(posted)
        if dt.tzinfo is None:
          dt = dt.replace(tzinfo=timezone.utc)
      except Exception:
        filtered.append(job)
        continue

      if dt >= cutoff:
        filtered.append(job)

    jobs = filtered
    last_updated = datetime.now(timezone.utc)
    print(f"Fetched and stored {len(jobs)} jobs at {last_updated.isoformat()}")

  except Exception as exc:
    print(f"Error fetching jobs: {exc}")

    # If no jobs loaded yet, provide small static sample so UI still works
    if not jobs:
      now = datetime.now(timezone.utc)
      iso_now = now.isoformat()
      jobs = [
        {
          "id": "sample-1",
          "title": "Frontend Developer",
          "company": "Sample Tech Ltd",
          "location": "Remote",
          "salary": "₹8–12 LPA",
          "jobType": "Full-time",
          "postedDate": iso_now,
          "description": "Work on modern web applications using React, HTML, CSS, and JavaScript.",
          "experienceLevel": "Mid",
          "applyUrl": "https://example.com/jobs/frontend-developer",
          "source": "Sample Data",
        },
        {
          "id": "sample-2",
          "title": "Software Engineer Intern",
          "company": "Sample Startup",
          "location": "Bengaluru, India",
          "salary": "₹20,000 / month",
          "jobType": "Internship",
          "postedDate": iso_now,
          "description": "Assist the engineering team with building and testing new product features.",
          "experienceLevel": "Internship",
          "applyUrl": "https://example.com/jobs/software-engineer-intern",
          "source": "Sample Data",
        },
      ]
      last_updated = now


@app.route("/")
def index():
  return render_template("index.html")


@app.get("/api/jobs")
def list_jobs():
  search = request.args.get("search", "", type=str) or ""
  location = request.args.get("location", "All", type=str) or "All"
  job_type = request.args.get("jobType", "All", type=str) or "All"
  experience = request.args.get("experience", "All", type=str) or "All"
  page = request.args.get("page", 1, type=int)
  limit = request.args.get("limit", 12, type=int)

  search_term = search.strip().lower()
  location_filter = location.strip().lower()
  job_type_filter = job_type.strip().lower()
  experience_filter = experience.strip().lower()

  filtered = list(jobs)

  if search_term:
    filtered = [
      job
      for job in filtered
      if search_term in f"{job.get('title', '')} {job.get('company', '')} {job.get('location', '')}".lower()
    ]

  if location_filter and location_filter != "all":
    filtered = [
      job
      for job in filtered
      if location_filter in (job.get("location") or "").lower()
    ]

  if job_type_filter and job_type_filter != "all":
    filtered = [
      job
      for job in filtered
      if job_type_filter in (job.get("jobType") or "").lower()
    ]

  if experience_filter and experience_filter != "all":
    filtered = [
      job
      for job in filtered
      if experience_filter == (job.get("experienceLevel") or "").lower()
    ]

  limit = max(1, min(int(limit or 12), 50))
  page = max(1, int(page or 1))
  start = (page - 1) * limit
  end = start + limit

  page_jobs = filtered[start:end]
  total = len(filtered)
  total_pages = max(1, (total + limit - 1) // limit)

  meta = {
    "total": total,
    "page": page,
    "totalPages": total_pages,
    "limit": limit,
    "lastUpdated": last_updated.isoformat() if last_updated else None,
  }

  return jsonify({"jobs": page_jobs, "meta": meta})


def setup_scheduler() -> None:
  scheduler = BackgroundScheduler(timezone="UTC")
  scheduler.add_job(fetch_jobs_from_sources, "cron", hour=1, minute=0)
  scheduler.start()
  atexit.register(lambda: scheduler.shutdown(wait=False))


fetch_jobs_from_sources()
setup_scheduler()


if __name__ == "__main__":
  app.run(debug=True)

