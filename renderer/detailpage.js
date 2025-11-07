const { ipcRenderer } = require('electron');

ipcRenderer.on('anime-selected', async (event, animeId) => {
  try {
    const url = `https://api.jikan.moe/v4/anime/${animeId}/full`; // Use /full for complete data
    const response = await fetch(url);
  
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  
    const data = await response.json();
    const anime = data.data;
  
    const animeDetails = document.getElementById('animeDetails');
    animeDetails.innerHTML = generateAnimeDetailsHTML(anime);
  
    // FIXED: Remove any existing listener first to prevent duplicates
    const watchlistButton = document.querySelector('.add-to-watchlist-detail');
    watchlistButton.replaceWith(watchlistButton.cloneNode(true));
    
    // Add fresh event listener
    document.querySelector('.add-to-watchlist-detail').addEventListener('click', () => {
      ipcRenderer.send('save-watchlist', anime);
      alert('✅ Added to watchlist!');
    });
  } catch (error) {
    console.error("Error fetching anime details:", error);
    document.getElementById('animeDetails').innerHTML = `
      <div class="error-state">
        <h3>Error loading anime details</h3>
        <p>Please try again later.</p>
      </div>
    `;
  }
});

// New function to generate complete details HTML
function generateAnimeDetailsHTML(anime) {
  return `
    <div class="details-content">
      <img src="${anime.images?.jpg?.image_url || ''}" 
           alt="${anime.title}" 
           class="details-poster">
      <div class="details-info">
        <h1>${anime.title}</h1>
        
        <!-- BASIC INFO SECTION -->
        <div class="details-meta">
          <div class="meta-card">
            <strong>Rating</strong>
            ${anime.rating || 'N/A'}
          </div>
          <div class="meta-card">
            <strong>Score</strong>
            ${anime.score || 'N/A'}
          </div>
          <div class="meta-card">
            <strong>Rank</strong>
            ${anime.rank ? `#${anime.rank}` : 'N/A'}
          </div>
          <div class="meta-card">
            <strong>Popularity</strong>
            ${anime.popularity ? `#${anime.popularity}` : 'N/A'}
          </div>
          <div class="meta-card">
            <strong>Episodes</strong>
            ${anime.episodes || 'N/A'}
          </div>
          <div class="meta-card">
            <strong>Status</strong>
            ${anime.status || 'N/A'}
          </div>
        </div>

        <!-- GENRES SECTION -->
        <div class="details-section">
          <h3>Genres</h3>
          <div class="genres-list">
            ${anime.genres && anime.genres.length > 0 
              ? anime.genres.map(genre => `<span class="genre-tag">${genre.name}</span>`).join('')
              : '<span class="muted">No genres listed</span>'
            }
          </div>
        </div>

        <!-- PRODUCTION INFO SECTION -->
        <div class="details-section">
          <h3>Production</h3>
          <div class="production-info">
            <div class="info-row">
              <strong>Studios:</strong>
              ${anime.studios && anime.studios.length > 0 
                ? anime.studios.map(studio => studio.name).join(', ')
                : 'N/A'
              }
            </div>
            <div class="info-row">
              <strong>Producers:</strong>
              ${anime.producers && anime.producers.length > 0 
                ? anime.producers.map(producer => producer.name).join(', ')
                : 'N/A'
              }
            </div>
            <div class="info-row">
              <strong>Source:</strong>
              ${anime.source || 'N/A'}
            </div>
          </div>
        </div>

        <!-- BROADCAST INFO SECTION -->
        <div class="details-section">
          <h3>Schedule</h3>
          <div class="broadcast-info">
            <div class="info-row">
              <strong>Aired:</strong>
              ${anime.aired?.string || 'N/A'}
            </div>
            <div class="info-row">
              <strong>Broadcast:</strong>
              ${anime.broadcast?.string || 'N/A'}
            </div>
          </div>
        </div>

        <!-- SYNOPSIS SECTION -->
        <div class="details-synopsis">
          <h3>Synopsis</h3>
          <p>${anime.synopsis || 'No synopsis available.'}</p>
        </div>

        <!-- ACTIONS SECTION -->
        <div class="details-actions">
          <button class="btn add-to-watchlist-detail" data-id="${anime.mal_id}">
            Add to Watchlist
          </button>
          <a href="${anime.url}" target="_blank" class="btn">
            View on MyAnimeList
          </a>
        </div>
      </div>
    </div>
  `;
}
