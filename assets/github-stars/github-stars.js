// Refreshes the star counts written in the page: <span data-stars="owner/repo">118</span>.
// The number in the HTML is the fallback: it stays when GitHub can't be reached or its rate limit is hit.
const byRepo = Map.groupBy(document.querySelectorAll("[data-stars]"), (el) => el.dataset.stars);

for (const [repo, els] of byRepo) {
  fetch(`https://api.github.com/repos/${repo}`)
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`GitHub answered ${res.status}`))))
    .then(({ stargazers_count }) => {
      for (const el of els) el.textContent = stargazers_count.toLocaleString("en");
    })
    .catch((err) => console.warn(`Star count of ${repo} not refreshed:`, err.message));
}
