const { ipcRenderer } = require('electron');

const searchEl = document.getElementById("q");
const searchBtn = document.getElementById("searchBtn");
const resultEl = document.getElementById("results");
const statusEl = document.getElementById("status");
const gotoWatchlist = document.getElementById("gotoWatchlist");

function setStatus(msg, type = "info") {
  statusEl.textContent = msg || "";
  statusEl.className = `status ${type}`;
}
function renderResults(items = []) {
  resultEl.innerHTML = "";
  
  if (!items.length) {
    resultEl.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No anime found</h3>
        <p>Try different search terms</p>
      </div>
    `;
    return;
  }

  const frag = document.createDocumentFragment();
  
  items.forEach(anime => {
    const animeCard = document.createElement('div');
    animeCard.classList.add('anime-card');
    
    animeCard.innerHTML = `
  <div class="card-image">
    <img src="${anime.images?.jpg?.image_url || ''}"
         alt="${anime.title}"
         onerror="this.style.display='none'">
  </div>
  <div class="card-content">
    <h3 class="card-title">
      <a href="#" data-id="${anime.mal_id}" class="anime-detail-link">${anime.title}</a>
    </h3>
    <div class="card-meta">
      <div class="meta-item meta-rating">
        ⭐ ${anime.score || 'N/A'}
      </div>
    </div>
    <p class="card-description">${anime.synopsis ? anime.synopsis.slice(0, 100) + '...' : 'No description available.'}</p>
    <div class="card-actions">
      <button class="btn add-to-watchlist" data-id="${anime.mal_id}">
        📺 Add to Watchlist
      </button>
    </div>
  </div>
`;
    
    frag.appendChild(animeCard);
  });

  resultEl.appendChild(frag);
  addEventListeners(items);
}

// FIXED: New function to handle event listeners properly
// FIXED: New function to handle event listeners properly
function addEventListeners(items) {
  // Remove any existing event listeners to prevent duplicates
  resultEl.removeEventListener('click', handleResultClick);
  
  // Add single event listener using event delegation
  resultEl.addEventListener('click', handleResultClick);

  function handleResultClick(e) {
    // Handle anime title clicks
    if (e.target.classList.contains('anime-detail-link')) {
      e.preventDefault();
      const animeId = e.target.getAttribute('data-id');
      console.log('Opening anime details for ID:', animeId);
      ipcRenderer.send('anime-selected', animeId);
    }
  
    // Handle add to watchlist button clicks
    if (e.target.classList.contains('add-to-watchlist')) {
      const animeId = e.target.getAttribute('data-id');
      const anime = items.find(a => a.mal_id == animeId);
      if (anime) {
        console.log('Adding to watchlist:', anime.title);
        ipcRenderer.send('save-watchlist', anime);
        alert('✅ Added to watchlist!');
      
        // Show the watchlist button after adding
        if (gotoWatchlist) {
          gotoWatchlist.style.display = 'inline-block';
        }
      }
    }
  }
}
// Event Listeners
gotoWatchlist.addEventListener("click", (e) => {
  e.preventDefault();
  ipcRenderer.send("open-watchlist-window");
});

searchBtn.addEventListener("click", async () => {
  const animeTitle = searchEl.value.trim();
  
  if (!animeTitle) {
    alert('Please enter an anime title.');
    return;
  }

  setStatus('Searching...', 'loading');
  
  const url = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(animeTitle)}&order_by=popularity&sort=asc&limit=24`;

  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    
    const data = await response.json();
    
    if (!data.data || data.data.length === 0) {
      setStatus('No anime found.', 'error');
      renderResults([]);
    } else {
      setStatus(`Found ${data.data.length} results`, 'success');
      renderResults(data.data);
    }
  } catch (error) {
    console.error('Search error:', error);
    setStatus('Error searching. Please try again.', 'error');
    resultEl.innerHTML = `<p class="error">Error: ${error.message}</p>`;
  }
});

// Allow pressing Enter to search
searchEl.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    searchBtn.click();
  }
});

// IPC Listeners
ipcRenderer.on('watchlist-saved', (event, message) => {
  console.log('Watchlist saved:', message);
});

ipcRenderer.on('watchlist-error', (event, error) => {
  alert('Error: ' + error);
});

// Show watchlist button when anime is added
ipcRenderer.on('watchlist-updated', () => {
  if (gotoWatchlist) {
    gotoWatchlist.style.display = 'inline-block';
  }
});
