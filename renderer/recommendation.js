const { ipcRenderer } = require('electron');

document.addEventListener('DOMContentLoaded', () => {
  // Add event listener for watchlist navigation
  document.getElementById('gotoWatchlistFromRec').addEventListener('click', (e) => {
    e.preventDefault();
    ipcRenderer.send('open-watchlist-window');
  });

  loadTopAnime();
});

async function loadTopAnime() {
  const topAnimeDiv = document.getElementById('topAnime');
  
  try {
    const url = 'https://api.jikan.moe/v4/top/anime?limit=12';
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    const topAnime = data.data;

    if (!topAnime || topAnime.length === 0) {
      topAnimeDiv.innerHTML = '<p class="muted">No top anime found.</p>';
      return;
    }

    topAnimeDiv.innerHTML = '';
    const frag = document.createDocumentFragment();

    topAnime.forEach(anime => {
      const animeCard = document.createElement('div');
      animeCard.classList.add('anime-card');
      animeCard.innerHTML =`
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

    topAnimeDiv.appendChild(frag);

    // FIXED: Use event delegation to prevent duplicate listeners
    topAnimeDiv.addEventListener('click', (e) => {
      // Handle anime detail links
      if (e.target.classList.contains('anime-detail-link')) {
        e.preventDefault();
        const animeId = e.target.getAttribute('data-id');
        ipcRenderer.send('anime-selected', animeId);
      }
      
      // Handle watchlist buttons
      if (e.target.classList.contains('add-to-watchlist')) {
        const animeId = e.target.getAttribute('data-id');
        const anime = topAnime.find(a => a.mal_id == animeId);
        if (anime) {
          ipcRenderer.send('save-watchlist', anime);
          alert('✅ Added to watchlist!');
        }
      }
    });

  } catch (error) {
    console.error("Error fetching top anime:", error);
    topAnimeDiv.innerHTML = `
      <p class="error">Error loading top anime. Please try again later.</p>
    `;
  }
}