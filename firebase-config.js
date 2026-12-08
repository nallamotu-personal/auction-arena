// Firebase web config for project auction-arena-metaai (online rooms).
// These values are public by design; the database rules protect the data.
window.FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBI1jYENHvFbZpV69EBDI3G6qOtiZCwJ7M',
  authDomain: 'auction-arena-metaai.firebaseapp.com',
  databaseURL: 'https://auction-arena-metaai-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'auction-arena-metaai',
  storageBucket: 'auction-arena-metaai.firebasestorage.app',
  messagingSenderId: '167207500823',
  appId: '1:167207500823:web:6cfa7a9fd78c17f6a1f052',
};

// Most players connected at once before new visitors are asked to wait (free plan hard limit: 100).
// Players rejoining a room they were already in get a few extra reserved places.
window.ARENA_CAPACITY = 90;
