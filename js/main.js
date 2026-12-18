//api
const apiKey = "a129795fe7mshfef65379d0648e1p195d0fjsn93de6e75b2bf";
const apiHost = "imdb236.p.rapidapi.com";
const baseUrl = `https://${apiHost}/api/imdb`;

const apiHeaders = {
  "x-rapidapi-key": apiKey,
  "x-rapidapi-host": apiHost
};

//variables
let watchlist = JSON.parse(localStorage.getItem("moviehub_watchlist")) || []; 
//[] if nothing saved
let currentItems = [];
let homeMovies = [];
let homeTv = [];
let searchMatches = [];

//helper functions
//get runtime
//converts minutes to hours 
function getRuntime(minutes) {
  if (!minutes) return "";
  let hours = Math.floor(minutes / 60); //169 -> 2
  let mins = minutes % 60; //169 -> 49
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`; //2h 49m
}

//make item (clean the data that comes from api)
function makeItem(item, rank = null) {
  //destructuring (unpacks objects into variables)
  let {
    id,
    primaryTitle,
    type,
    description,
    primaryImage,
    thumbnails,
    trailer,
    startYear,
    endYear,
    runtimeMinutes,
    genres,
    averageRating
  } = item;

  //if no image -> second thumbnail -> placeholder
  let poster =
    primaryImage ||
    (thumbnails && thumbnails[1]
      ? thumbnails[1].url
      : "https://via.placeholder.com/300x450?text=No+Poster");

  //if there is no value -> default value
  return {
    id: id,
    rank: rank,
    primaryTitle: primaryTitle || "Untitled",
    type: type || "movie",
    description: description || "No description available.",
    primaryImage: poster,
    trailer: trailer || "",
    startYear: startYear || "",
    endYear: endYear || null,
    runtimeMinutes: runtimeMinutes || null,
    genres: Array.isArray(genres) ? genres : [],
    averageRating: averageRating || "N/A"
  };
}

//find item in all the arrays
function findItem(id) {
  //spread op
  let allItems = [
    ...currentItems,
    ...homeMovies,
    ...homeTv,
    ...watchlist,
    ...searchMatches
  ];
  //for of
  for (let item of allItems) {
    if (item.id === id) {
      return item;
    }
  }
  return null;
}

//navbar
function navbar() {
  let currentFile = window.location.pathname.split("/").pop() || "index.html"; //ex: movies.html
  let navLinks = document.querySelectorAll(".navbar-nav .nav-link");

  //active link
  navLinks.forEach((link) => {
    if (link.getAttribute("href") === currentFile) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    } else {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
    }
  });

  //search icon (svg) the magnifiying glass
  if (!document.getElementById("search")) {
    let svgContainer = document.createElement("div");
    svgContainer.style.display = "none";
    svgContainer.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg">
        <symbol id="search" viewBox="0 0 16 16" fill="currentColor">
          <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0"/>
        </symbol>
      </svg>
    `;
    document.body.prepend(svgContainer);
  }
}

//watchlist
//save in localStorage
function saveData() {
  localStorage.setItem("moviehub_watchlist", JSON.stringify(watchlist));
}

//is this item saved? -> true or false
function isSaved(id) {
  return watchlist.some((item) => item.id === id);
}

//add or remove from watchlist
function toggleSave(id) {
  let index = watchlist.findIndex((item) => item.id === id); //-1 -> not saved
  if (index !== -1) {
    //delete
    watchlist.splice(index, 1);
  } else {
    //add
    let item = findItem(id); //search in all arrays
    if (item) watchlist.push(item); //adds to the end of the watchlist array
  }
  saveData(); //converts the watchlist array to a JSON string and saves it in localStorage
  refreshPage();
}

//cards
function showCards(containerId, itemsList) {
  let container = document.getElementById(containerId);
  if (!container) return;

  let box = "";
  for (let i = 0; i < itemsList.length; i++) {
    let item = itemsList[i];
    let saved = isSaved(item.id); //boolean to check if its in watchlist

    //year and runtime
    let yearText =
      item.type !== "movie" && item.endYear
        ? `${item.startYear}&ndash;${item.endYear}`
        : item.startYear;

    let runtimeText = getRuntime(item.runtimeMinutes);
    let metaLine = [yearText, runtimeText].filter(Boolean).join(" &bull; ");

    //genres (first 2 only)
    let genresBox = "";
    let topGenres = item.genres.slice(0, 2); //to keep it at 2 genres at most
    for (let j = 0; j < topGenres.length; j++) {
      genresBox += `<span class="genre-pill">${topGenres[j]}</span>`;
    }

    //card
    box += `
      <div class="col">
        <div class="media-card">
          <div class="poster-wrapper" onclick="showDetails('${item.id}')">
            <img src="${item.primaryImage}" alt="${item.primaryTitle}" loading="lazy" />
            ${item.rank ? `<span class="rank-badge">#${item.rank}</span>` : ""}
            <button
              class="bookmark-btn ${saved ? "saved" : ""}"
              title="${saved ? "Remove from Watchlist" : "Add to Watchlist"}"
              onclick="event.stopPropagation(); toggleSave('${item.id}')" 
          
            > 
          
              ${saved ? "&#9733;" : "&#9734;"}
            </button>
          </div>
          <div class="card-content">
            <h3 class="media-title" onclick="showDetails('${item.id}')">${item.primaryTitle}</h3>
            <div class="media-meta">${metaLine}</div>
            <div class="mb-2">${genresBox}</div>
            <div class="mt-auto d-flex justify-content-between align-items-center pt-2 border-top border-subtle">
              <span class="small fw-semibold">
                <span class="text-gold me-1">&#9733;</span>${item.averageRating}
              </span>
              <span class="small text-secondary-light" style="cursor: pointer;" onclick="showDetails('${item.id}')">
                Details
              </span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  container.innerHTML = box;
}

//get data
async function getData(endpoint) {
  //steps
  //check sessionStorage first
  let cached = sessionStorage.getItem(endpoint);
  if (cached) {
    return JSON.parse(cached);
  }

  //send request
  let data = await fetch(`${baseUrl}${endpoint}`, {
    method: "GET",
    headers: apiHeaders
  });

  if (!data.ok) {
    console.error("API Error:", data.status);
    return [];
  }

  //response -> json to js
  let res = await data.json();

  //save in sessionStorage
  try {
    sessionStorage.setItem(endpoint, JSON.stringify(res));
  } catch (e) {
    // if sessionStorage is full, continue without error
  }

  //return the result
  return res;
}

//home page
async function homePage() {
  //hero movie interstellar (hardcoded)
  let heroMovie = {
    id: "tt0816692",
    primaryTitle: "Interstellar",
    type: "movie",
    description:
      "When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot, Joseph Cooper, is tasked to pilot a spacecraft, along with a team of researchers, to find a new planet for humans.",
    primaryImage:
      "https://m.media-amazon.com/images/M/MV5BYzdjMDAxZGItMjI2My00ODA1LTlkNzItOWFjMDU5ZDJlYWY3XkEyXkFqcGc@.jpg",
    trailer: "https://www.youtube.com/watch?v=827FNDpQWrQ",
    startYear: 2014,
    runtimeMinutes: 169,
    genres: ["Adventure", "Drama", "Sci-Fi"],
    averageRating: 8.7
  };

  homeMovies.push(heroMovie); //add hero movie to watchlist

  //hero buttons
  let heroWatchlistBtn = document.getElementById("heroWatchlistBtn");
  let heroDetailsBtn = document.getElementById("heroDetailsBtn");

  //arrow function to check if the hero movie is saved in the watchlist and update the button text accordingly
  const updateHeroBtn = () => {
    if (!heroWatchlistBtn) return;
    heroWatchlistBtn.innerHTML = isSaved(heroMovie.id)
      ? `<span class="text-gold me-1">&#9733;</span> In Watchlist`
      : `+ Add to Watchlist`;
  };

  updateHeroBtn();

  if (heroWatchlistBtn) {
    heroWatchlistBtn.addEventListener("click", () => {
      toggleSave(heroMovie.id);
      updateHeroBtn();
    });
  }

  if (heroDetailsBtn) {
    heroDetailsBtn.addEventListener("click", () => {
      showDetails(heroMovie.id);
    });
  }

  //get movies and tv
  let moviesRes = await getData("/top250-movies");
  let tvRes = await getData("/top250-tv");

  //map
  homeMovies = [
    heroMovie,
    ...moviesRes.slice(0, 5).map((item, idx) => makeItem(item, idx + 1))
  ];
  homeTv = tvRes.slice(0, 5).map((item, idx) => makeItem(item, idx + 1));

  //show cards and removes interstellar from the trending movies row
  showCards("trendingMoviesRow", homeMovies.slice(1));
  showCards("trendingTvRow", homeTv);
}

//catalog page (movies and tv)
async function catalogPage(type) {
  let endpoint = type === "movies" ? "/top250-movies" : "/top250-tv";
  // let spinner = document.getElementById("loadingSpinner");

  //get data
  let data = await getData(endpoint);
  currentItems = data.map((item, idx) => makeItem(item, idx + 1));

  //hide spinner and show cards
  // if (spinner) spinner.classList.add("d-none");
  showCatalog();

  //filter by genre
  let genreBtns = document.querySelectorAll("#genreFilters .filter-pill");
  //foreach (genre button filters)
  genreBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      genreBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      showCatalog();
    });
  });

  //sort
  let sortSelect = document.getElementById("sortSelect");
  if (sortSelect) {
    sortSelect.addEventListener("change", showCatalog);
  }

  //grid and list view
  let gridBtn = document.getElementById("gridViewBtn");
  let listBtn = document.getElementById("listViewBtn");
  let catalogGrid = document.getElementById("catalogGrid");

  if (gridBtn && listBtn && catalogGrid) {
    gridBtn.addEventListener("click", () => {
      gridBtn.classList.add("active");
      listBtn.classList.remove("active");
      catalogGrid.className =
        "row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-5 g-4";
    });

    listBtn.addEventListener("click", () => {
      listBtn.classList.add("active");
      gridBtn.classList.remove("active");
      catalogGrid.className = "row row-cols-1 row-cols-md-2 g-3";
    });
  }
}

//filter and sort then show
function showCatalog() {
  let activeGenreBtn = document.querySelector("#genreFilters .filter-pill.active");
  let selectedGenre = activeGenreBtn
    ? activeGenreBtn.getAttribute("data-genre")
    : "All";
  let sortSelect = document.getElementById("sortSelect");
  let sortBy = sortSelect ? sortSelect.value : "rank";

  let filtered = [...currentItems];

  //filter
  if (selectedGenre !== "All") {
    filtered = filtered.filter((item) => item.genres.includes(selectedGenre));
  }

  //sort
  if (sortBy === "rating") {
    filtered.sort(
      (a, b) =>
        (parseFloat(b.averageRating) || 0) - (parseFloat(a.averageRating) || 0)
    );
  } else if (sortBy === "year") {
    filtered.sort((a, b) => (b.startYear || 0) - (a.startYear || 0));
  } else {
    filtered.sort((a, b) => a.rank - b.rank);
  }

  //count
  let titlesCount = document.getElementById("titlesCount");
  if (titlesCount) titlesCount.innerHTML = `${filtered.length} titles`;

  showCards("catalogGrid", filtered);
}

//watchlist page
function watchlistPage() {
  //type filters (all - movies - tv)
  let typeBtns = document.querySelectorAll("#typeFilters .filter-pill");
  typeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      typeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      showWatchlist();
    });
  });

  showWatchlist();
}

function showWatchlist() {
  //counts
  let savedStat = document.getElementById("savedStat");
  if (savedStat) savedStat.innerHTML = watchlist.length;

  //filter
  let moviesOnly = watchlist.filter((item) => item.type === "movie");
  let tvOnly = watchlist.filter((item) => item.type !== "movie");

  let countAll = document.getElementById("countAll");
  let countMovies = document.getElementById("countMovies");
  let countTv = document.getElementById("countTv");
  if (countAll) countAll.innerHTML = watchlist.length;
  if (countMovies) countMovies.innerHTML = moviesOnly.length;
  if (countTv) countTv.innerHTML = tvOnly.length;

  //active tab checks which filter is active (all - movies - tv) defaulting to all if none is active
  let activeTabBtn = document.querySelector("#typeFilters .filter-pill.active");
  let activeTab = activeTabBtn ? activeTabBtn.getAttribute("data-type") : "all";

  let filtered = watchlist;
  if (activeTab === "movie") filtered = moviesOnly;
  if (activeTab === "tv") filtered = tvOnly;

  //empty state
  let emptyState = document.getElementById("emptyState");
  if (emptyState) {
    if (filtered.length === 0) {
      emptyState.classList.remove("d-none");
    } else {
      emptyState.classList.add("d-none");
    }
  }

  showCards("userListGrid", filtered);
}

//show the page again after any change
function refreshPage() {
  let page = document.body.dataset.page;
  if (page === "home") {
    showCards("trendingMoviesRow", homeMovies.slice(1));
    showCards("trendingTvRow", homeTv);
  } else if (page === "movies" || page === "tv") {
    showCatalog();
  } else if (page === "watchlist") {
    showWatchlist();
  }
}

//search
function searchBar() {
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  if (!searchInput || !searchResults) return;

  let timer;

  //search function
  const search = async (query) => {
    if (query.length < 2) {
      searchResults.classList.add("d-none");
      searchResults.innerHTML = "";
      return;
    }
    //autocomplete api call

    try {
      const res = await getData(`/autocomplete?query=${encodeURIComponent(query)}`);
      searchMatches = (Array.isArray(res) ? res : []).slice(0, 6).map((item) => makeItem(item));

      if (searchMatches.length === 0) {
        searchResults.innerHTML = `<div class="p-3 small text-secondary-light">No results found</div>`;
      } else {
        searchResults.innerHTML = searchMatches.map((item) => `
          <div class="search-item" onclick="showDetails('${item.id}')">
            <img src="${item.primaryImage}" alt="${item.primaryTitle}" />
            <div>
              <div class="small fw-semibold text-white">${item.primaryTitle}</div>
              <div class="small text-secondary-light">${item.startYear} • ★ ${item.averageRating}</div>
            </div>
          </div>
        `).join("");
      }

      searchResults.classList.remove("d-none");
    } catch (error) {
      searchResults.innerHTML = `<div class="p-3 small text-secondary-light">Search is unavailable right now.</div>`;
      searchResults.classList.remove("d-none");
    }
  };
//resets the timer on every input event and calls the search function after 400ms of inactivity (too avoid excessive API calls while typing)
  searchInput.addEventListener("input", () => {
    clearTimeout(timer);
    const query = searchInput.value.trim();
    timer = setTimeout(() => search(query), 400);
  });

  document.addEventListener("click", (event) => {
    if (!searchInput.closest(".search-wrapper")?.contains(event.target)) {
      searchResults.classList.add("d-none");
    }
  });
}

//details modal
async function showDetails(imdbId) {
  let modalEl = document.getElementById("detailsModal");
  let modalTitle = document.getElementById("modalTitle");
  let modalBody = document.getElementById("modalBody");
  if (!modalEl) return;

  //steps
  //open modal with loading
  // modalTitle.innerHTML = "Loading...";
  // modalBody.innerHTML = `<div class="text-center py-4"><div class="spinner-border text-gold"></div></div>`;

  //bootstrap js loaded -> bootstrap modal, else -> open it by hand using css classes and styles
  if (window.bootstrap && window.bootstrap.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
  } else {
    modalEl.classList.add("show");
    modalEl.style.display = "block";
    modalEl.style.backgroundColor = "rgba(0, 0, 0, 0.75)";
    modalEl.querySelectorAll('[data-bs-dismiss="modal"]').forEach((btn) => {
      btn.onclick = () => {
        modalEl.classList.remove("show");
        modalEl.style.display = "none";
      };
    });
  }

  //get data from api
  let data = await getData(`/${imdbId}`);
  let item = makeItem(data);

  //joins directors and cast
  let directors = data.directors
    ? data.directors.map((d) => d.fullName).join(", ")
    : "N/A";

  //filter then map (first 5 actors)
  let cast = data.cast
    ? data.cast
        .filter((c) => c.job === "actor" || c.job === "actress")
        .slice(0, 5)
        .map((c) => c.fullName)
        .join(", ")
    : "N/A";

  let genresBox = "";
  for (let i = 0; i < item.genres.length; i++) {
    genresBox += `<span class="genre-pill">${item.genres[i]}</span>`;
  }

  //show data in modal
  modalTitle.innerHTML = item.primaryTitle;
  modalBody.innerHTML = `
    <div class="row g-4">
      <div class="col-md-4">
        <img src="${item.primaryImage}" class="img-fluid rounded" alt="${item.primaryTitle}" />
      </div>
      <div class="col-md-8">
        <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
          <span class="text-gold fw-bold">&#9733; ${item.averageRating}</span>
          <span class="text-secondary-light">${item.startYear}</span>
          <span class="text-secondary-light">${getRuntime(item.runtimeMinutes)}</span>
          ${data.contentRating ? `<span class="badge bg-secondary">${data.contentRating}</span>` : ""}
        </div>
        <div class="mb-3">${genresBox}</div>
        <p class="text-secondary-light">${item.description}</p>
        <p class="small mb-1"><strong>Director:</strong> <span class="text-secondary-light">${directors}</span></p>
        <p class="small mb-4"><strong>Cast:</strong> <span class="text-secondary-light">${cast}</span></p>
        ${
          item.trailer
            ? `<a href="${item.trailer}" target="_blank" class="btn btn-gold btn-sm px-3">
                 &#9654; Watch Trailer
               </a>`
            : ""
        }
      </div>
    </div>
  `;
}

//run navbar and search
navbar();
searchBar();

//which page are we in
let currentPage = document.body.dataset.page;

//run the function of this page
if (currentPage === "home") {
  homePage();
} else if (currentPage === "movies") {
  catalogPage("movies");
} else if (currentPage === "tv") {
  catalogPage("tv");
} else if (currentPage === "watchlist") {
  watchlistPage();
}


