const jobsGridEl = document.getElementById("jobs-grid");
const jobsEmptyEl = document.getElementById("jobs-empty");
const jobsLoadingEl = document.getElementById("jobs-loading");
const lastUpdatedEl = document.getElementById("last-updated");

const searchInputEl = document.getElementById("search-input");
const locationFilterEl = document.getElementById("location-filter");
const experienceFilterEl = document.getElementById("experience-filter");
const jobTypeFilterEl = document.getElementById("jobtype-filter");

const prevPageBtn = document.getElementById("prev-page");
const nextPageBtn = document.getElementById("next-page");
const pageInfoEl = document.getElementById("page-info");

let state = {
  page: 1,
  totalPages: 1,
  limit: 12,
  search: "",
  location: "All",
  experience: "All",
  jobType: "All",
};

function setLoading(isLoading) {
  jobsLoadingEl.classList.toggle("hidden", !isLoading);
}

function updateLastUpdated(meta) {
  if (!meta || !meta.lastUpdated) {
    lastUpdatedEl.textContent = "";
    return;
  }

  const dt = new Date(meta.lastUpdated);
  if (Number.isNaN(dt.getTime())) {
    lastUpdatedEl.textContent = "";
    return;
  }

  lastUpdatedEl.textContent = `Last updated: ${dt.toLocaleString()}`;
}

function updatePagination(meta) {
  if (!meta) return;
  state.page = meta.page;
  state.totalPages = meta.totalPages;

  pageInfoEl.textContent = `Page ${meta.page} of ${meta.totalPages}`;
  prevPageBtn.disabled = meta.page <= 1;
  nextPageBtn.disabled = meta.page >= meta.totalPages;
}

function createJobCard(job) {
  const card = document.createElement("article");
  card.className = "job-card";

  const header = document.createElement("div");
  header.className = "job-header";

  const left = document.createElement("div");
  const titleEl = document.createElement("h2");
  titleEl.className = "job-title";
  titleEl.textContent = job.title || "Untitled role";

  const companyEl = document.createElement("div");
  companyEl.className = "job-company";
  companyEl.textContent = job.company || "Unknown company";

  left.appendChild(titleEl);
  left.appendChild(companyEl);

  const salaryBadge = document.createElement("div");
  salaryBadge.className = "badge accent";
  salaryBadge.textContent = job.salary || "Salary not disclosed";

  header.appendChild(left);
  header.appendChild(salaryBadge);

  const meta = document.createElement("div");
  meta.className = "job-meta";

  const locationBadge = document.createElement("span");
  locationBadge.className = "badge";
  locationBadge.textContent = job.location || "Location not specified";

  const typeBadge = document.createElement("span");
  typeBadge.className = "badge";
  typeBadge.textContent = job.jobType || "Job type not specified";

  const experienceBadge = document.createElement("span");
  experienceBadge.className = "badge";
  experienceBadge.textContent = job.experienceLevel
    ? `${job.experienceLevel} level`
    : "Experience not specified";

  const postedBadge = document.createElement("span");
  postedBadge.className = "badge";
  if (job.postedDate) {
    const dt = new Date(job.postedDate);
    postedBadge.textContent = Number.isNaN(dt.getTime())
      ? `Posted: ${job.postedDate}`
      : `Posted: ${dt.toLocaleDateString()}`;
  } else {
    postedBadge.textContent = "Posted date: N/A";
  }

  meta.appendChild(locationBadge);
  meta.appendChild(typeBadge);
  meta.appendChild(experienceBadge);
  meta.appendChild(postedBadge);

  const desc = document.createElement("p");
  desc.className = "job-description";
  desc.textContent = job.description || "No description available.";

  const footer = document.createElement("div");
  footer.className = "job-footer";

  const sourceEl = document.createElement("div");
  sourceEl.className = "source";
  sourceEl.textContent = job.source ? `Source: ${job.source}` : "";

  const applyBtn = document.createElement("a");
  applyBtn.className = "btn primary";
  applyBtn.textContent = "Apply Now";
  applyBtn.href = job.applyUrl || "#";
  applyBtn.target = "_blank";
  applyBtn.rel = "noopener noreferrer";

  footer.appendChild(sourceEl);
  footer.appendChild(applyBtn);

  card.appendChild(header);
  card.appendChild(meta);
  card.appendChild(desc);
  card.appendChild(footer);

  return card;
}

async function loadJobs() {
  setLoading(true);
  jobsGridEl.innerHTML = "";
  jobsEmptyEl.classList.add("hidden");

  const params = new URLSearchParams({
    page: String(state.page),
    limit: String(state.limit),
    search: state.search,
    location: state.location,
    experience: state.experience,
    jobType: state.jobType,
  });

  try {
    const res = await fetch(`/api/jobs?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Failed to load jobs: HTTP ${res.status}`);
    }

    const data = await res.json();
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];

    if (!jobs.length) {
      jobsEmptyEl.classList.remove("hidden");
    } else {
      for (const job of jobs) {
        const card = createJobCard(job);
        jobsGridEl.appendChild(card);
      }
    }

    updatePagination(data.meta);
    updateLastUpdated(data.meta);
  } catch (err) {
    console.error(err);
    jobsEmptyEl.classList.remove("hidden");
    jobsEmptyEl.textContent =
      "Unable to load jobs at the moment. Please try again later.";
  } finally {
    setLoading(false);
  }
}

function debounce(fn, delay) {
  let timeoutId;
  return function debounced(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

searchInputEl.addEventListener(
  "input",
  debounce(() => {
    state.search = searchInputEl.value.trim();
    state.page = 1;
    loadJobs();
  }, 300),
);

locationFilterEl.addEventListener("change", () => {
  state.location = locationFilterEl.value;
  state.page = 1;
  loadJobs();
});

experienceFilterEl.addEventListener("change", () => {
  state.experience = experienceFilterEl.value;
  state.page = 1;
  loadJobs();
});

jobTypeFilterEl.addEventListener("change", () => {
  state.jobType = jobTypeFilterEl.value;
  state.page = 1;
  loadJobs();
});

prevPageBtn.addEventListener("click", () => {
  if (state.page > 1) {
    state.page -= 1;
    loadJobs();
  }
});

nextPageBtn.addEventListener("click", () => {
  if (state.page < state.totalPages) {
    state.page += 1;
    loadJobs();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  loadJobs();
});

