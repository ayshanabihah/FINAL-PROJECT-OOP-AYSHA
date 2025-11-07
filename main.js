const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let watchlistWindow;
let animeDetailWindow;

// Ensure data directory exists
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.loadFile('renderer/index.html');
}

function createAnimeDetailWindow() {
  if (animeDetailWindow) {
    animeDetailWindow.focus();
    return;
  }

  animeDetailWindow = new BrowserWindow({
    width: 800,
    height: 600,
    parent: mainWindow,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  animeDetailWindow.loadFile('renderer/detailpage.html');
  
  animeDetailWindow.on('closed', () => {
    animeDetailWindow = null;
  });
}

function createWatchlistWindow() {
  // If window already exists, focus it instead of creating new one
  if (watchlistWindow && !watchlistWindow.isDestroyed()) {
    watchlistWindow.focus();
    return watchlistWindow;
  }

  watchlistWindow = new BrowserWindow({
    width: 900,
    height: 700,
    parent: mainWindow,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  watchlistWindow.loadFile('renderer/watchlist.html');
  
  // Send watchlist data when window is ready
  watchlistWindow.webContents.once('did-finish-load', () => {
    const watchlist = getWatchlist();
    watchlistWindow.webContents.send('watchlist-data', watchlist);
  });

  watchlistWindow.on('closed', () => {
    watchlistWindow = null;
  });

  return watchlistWindow;
}

// IPC Handlers
ipcMain.on('open-watchlist-window', () => {
  console.log('Opening watchlist window...');
  createWatchlistWindow();
});

ipcMain.on('anime-selected', (event, animeId) => {
  console.log('Opening anime details for ID:', animeId);
  createAnimeDetailWindow();
  
  animeDetailWindow.webContents.once('did-finish-load', () => {
    animeDetailWindow.webContents.send('anime-selected', animeId);
  });
});
// ADD THIS TO YOUR main.js - Required for CREATE operation
ipcMain.on('save-watchlist', (event, animeData) => {
  const filePath = path.join(__dirname, 'data', 'watchlist.json');
  let watchlist = [];

  if (fs.existsSync(filePath)) {
    try {
      watchlist = JSON.parse(fs.readFileSync(filePath));
    } catch (error) {
      console.error('Error reading watchlist file:', error);
      watchlist = [];
    }
  }

  // Check if anime already exists
  const existingIndex = watchlist.findIndex(anime => anime.mal_id === animeData.mal_id);
  if (existingIndex === -1) {
    // Add default fields for new anime
    const animeWithDefaults = {
      ...animeData,
      status: 'planning',
      progress: 0,
      review: '',
      personal_score: '', 
      api_score: animeData.score || '-'
    };
    watchlist.push(animeWithDefaults);
  }

  fs.writeFileSync(filePath, JSON.stringify(watchlist, null, 2));
  event.reply('watchlist-saved', 'Anime added to watchlist!');
});

ipcMain.on('update-watchlist-bulk', (event, updateData) => {
  const filePath = path.join(__dirname, 'data', 'watchlist.json');
  let watchlist = [];

  if (fs.existsSync(filePath)) {
    try {
      watchlist = JSON.parse(fs.readFileSync(filePath));
    } catch (error) {
      console.error('Error reading watchlist file:', error);
    }
  }

  // Update all fields for the anime
  watchlist = watchlist.map(anime => {
    if (anime.mal_id == updateData.id) {
      return { ...anime, ...updateData.updates };
    }
    return anime;
  });

  try {
    fs.writeFileSync(filePath, JSON.stringify(watchlist, null, 2));
    
    // ONLY send success message - let the watchlist.js handle the refresh
    event.reply('update-success', 'Anime updated successfully!');
  } catch (error) {
    console.error('Error updating watchlist:', error);
    event.reply('update-error', 'Failed to update anime');
  }
});

ipcMain.on('request-watchlist-data', (event) => {
  const watchlist = getWatchlist();
  event.reply('watchlist-data', watchlist);
});

function getWatchlist() {
  const filePath = path.join(__dirname, 'data', 'watchlist.json');
  
  if (fs.existsSync(filePath)) {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8')) || [];
    } catch (error) {
      console.error('Error parsing watchlist file:', error);
      return [];
    }
  } else {
    return [];
  }
}
// ADD THIS DELETE HANDLER to your main.js
ipcMain.on('delete-watchlist', (event, mal_id) => {
  const filePath = path.join(__dirname, 'data', 'watchlist.json');
  let watchlist = [];

  if (fs.existsSync(filePath)) {
    try {
      watchlist = JSON.parse(fs.readFileSync(filePath));
    } catch (error) {
      console.error('Error reading watchlist file:', error);
    }
  }

  // Remove the anime from watchlist
  watchlist = watchlist.filter(anime => anime.mal_id != mal_id);

  try {
    fs.writeFileSync(filePath, JSON.stringify(watchlist, null, 2));
    
    // Send success message
    event.reply('delete-success', 'Anime removed from watchlist!');
  } catch (error) {
    console.error('Error updating watchlist:', error);
  }
});

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});
