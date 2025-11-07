const { ipcRenderer } = require('electron');

let allWatchlistData = [];

// Request watchlist data when page loads
document.addEventListener('DOMContentLoaded', () => {
  console.log('Watchlist page loaded, requesting data...');
  ipcRenderer.send('request-watchlist-data');
  initializeFilterButtons();
});

// Initialize filter buttons
function initializeFilterButtons() {
  const filterButtons = document.querySelectorAll('.filter-btn');
  
  filterButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      const filter = e.target.getAttribute('data-filter');
      
      // Update active button
      filterButtons.forEach(btn => btn.classList.remove('active'));
      e.target.classList.add('active');
      
      // Filter the watchlist
      filterWatchlist(filter);
    });
  });
}

// Listen for watchlist data
ipcRenderer.on('watchlist-data', (event, watchlist) => {
  console.log('Received watchlist data:', watchlist);
  allWatchlistData = watchlist;
  filterWatchlist('all'); // Show all by default
});

// Update success handler
ipcRenderer.on('update-success', (event, message) => {
  alert('✅ ' + message);
  
  // Refresh filters after update
  const currentFilter = document.querySelector('.filter-btn.active')?.getAttribute('data-filter') || 'all';
  setTimeout(() => filterWatchlist(currentFilter), 100);
});

// Update error handler
ipcRenderer.on('update-error', (event, error) => {
  alert('❌ ' + error);
});

// Filter watchlist by status
function filterWatchlist(statusFilter) {
  let filteredData;
  
  if (statusFilter === 'all') {
    filteredData = allWatchlistData;
  } else {
    filteredData = allWatchlistData.filter(anime => anime.status === statusFilter);
  }
  
  console.log(`Filtering by ${statusFilter}:`, filteredData.length, 'items');
  renderWatchlistTable(filteredData);
}

// Render the watchlist table
function renderWatchlistTable(watchlist) {
  const tbody = document.getElementById('watchlistBody');
  tbody.innerHTML = '';

  console.log('Rendering watchlist with', watchlist.length, 'items');

  if (!watchlist || watchlist.length === 0) {
    const currentFilter = document.querySelector('.filter-btn.active')?.getAttribute('data-filter') || 'all';
    let message = 'No anime in your watchlist yet.';
    
    if (currentFilter !== 'all') {
      message = `No anime with status "${currentFilter}".`;
    }
    
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="muted">
          ${message}<br>
          <small>Go to Search or Top Anime to add some!</small>
        </td>
      </tr>
    `;
    return;
  }

  watchlist.forEach((anime, index) => {
    console.log(`Anime ${index + 1}:`, anime.title, 'ID:', anime.mal_id);
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <img src="${anime.images?.jpg?.image_url || ''}" 
             alt="${anime.title}" 
             class="thumbnail"
             onerror="this.style.display='none'">
        ${anime.title}
      </td>
      <td>
        <select data-id="${anime.mal_id}" data-field="status" class="status-select">
          <option value="planning" ${anime.status === 'planning' ? 'selected' : ''}>Planning</option>
          <option value="watching" ${anime.status === 'watching' ? 'selected' : ''}>Watching</option>
          <option value="completed" ${anime.status === 'completed' ? 'selected' : ''}>Completed</option>
          <option value="dropped" ${anime.status === 'dropped' ? 'selected' : ''}>Dropped</option>
        </select>
      </td>
      <td>
        <input type="number" 
               value="${anime.progress || 0}" 
               data-id="${anime.mal_id}" 
               data-field="progress" 
               min="0" 
               max="${anime.episodes || 1000}" 
               class="progress-input">
        ${anime.episodes ? `/ ${anime.episodes}` : ''}
      </td>
      <td>
        <textarea rows="2" 
                  data-id="${anime.mal_id}" 
                  data-field="review" 
                  class="review-textarea"
                  placeholder="Your review...">${anime.review || ''}</textarea>
      </td>
      <td>
        <input type="number"
               value="${anime.personal_score || ''}"
               data-id="${anime.mal_id}"
               data-field="personal_score"
               min="1" 
               max="10"
               step="0.5"
               class="score-input"
               placeholder="Your score">
      </td>
      <td>
        <button class="update-btn" data-id="${anime.mal_id}">Update</button>
        <button class="delete-btn" data-id="${anime.mal_id}">Delete</button>
      </td>
    `;
    
    tbody.appendChild(tr);
  });

  // Add event listeners after rendering
  addTableEventListeners();
}

// Add event listeners to table elements
function addTableEventListeners() {
  // Update buttons
  document.querySelectorAll('.update-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const mal_id = e.target.getAttribute('data-id');
      const row = e.target.closest('tr');
      const status = row.querySelector('.status-select').value;
      const progress = row.querySelector('.progress-input').value;
      const review = row.querySelector('.review-textarea').value;
      const personal_score = row.querySelector('.score-input').value;
      
      // Send to main process
      ipcRenderer.send('update-watchlist-bulk', { 
        id: mal_id, 
        updates: {
          status: status,
          progress: parseInt(progress) || 0,
          review: review,
          personal_score: personal_score ? parseFloat(personal_score) : ''
        }
      });
    });
  });

  // Delete buttons
  document.querySelectorAll('.delete-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const mal_id = e.target.getAttribute('data-id');
      if (confirm('Are you sure you want to remove this anime from your watchlist?')) {
        ipcRenderer.send('delete-watchlist', mal_id);
      }
    });
  });
}

// Add this with your other IPC listeners
ipcRenderer.on('delete-success', (event, message) => {
  alert('✅ ' + message);
  
  // Refresh the current filter view
  const currentFilter = document.querySelector('.filter-btn.active')?.getAttribute('data-filter') || 'all';
  setTimeout(() => filterWatchlist(currentFilter), 100);
});

// Listen for updates to refresh the table
ipcRenderer.on('watchlist-updated', (event, watchlist) => {
  console.log('Watchlist updated, refreshing table...');
  allWatchlistData = watchlist;
  const currentFilter = document.querySelector('.filter-btn.active').getAttribute('data-filter');
  filterWatchlist(currentFilter);
});