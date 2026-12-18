// ═══════════════════════════════════════════════════
// FIREBASE CONFIGURATION
// Replace with your own Firebase project config.
// Steps:
//   1. Go to https://console.firebase.google.com
//   2. Create project → Add web app
//   3. Copy the firebaseConfig object below
//   4. Enable Authentication → Email/Password
//   5. Enable Authentication → Anonymous
//   6. Enable Firestore and Realtime Database
//   7. Add databaseURL and measurementId from Firebase Console
//   8. Set database rules (see SETUP.md)
// ═══════════════════════════════════════════════════

const firebaseConfig = {
  apiKey: "AIzaSyASwKMdpU0bDlQxfIFLcjG1JlnS_TfpoAA",
  authDomain: "cse-radar-8d787.firebaseapp.com",
  projectId: "cse-radar-8d787",
  storageBucket: "cse-radar-8d787.firebasestorage.app",
  messagingSenderId: "260532979481",
  appId: "1:260532979481:web:76b82f34e31c4be858a788",
  databaseURL: "https://cse-radar-8d787-default-rtdb.firebaseio.com",
  measurementId: "G-0EQDHSCBNC"
};

// Initialize Firebase
const app  = firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();
const hasRealtimeDatabaseSdk = typeof firebase.database === 'function';
if (firebaseConfig.databaseURL && !hasRealtimeDatabaseSdk) {
  console.error('Realtime Database SDK is unavailable; presence tracking is disabled.');
}
const realtimeDb = firebaseConfig.databaseURL && hasRealtimeDatabaseSdk
  ? firebase.database(app)
  : null;

// Keep anonymous presence auth separate so it does not affect the admin login state.
const presenceApp = firebaseConfig.databaseURL && hasRealtimeDatabaseSdk
  ? firebase.initializeApp(firebaseConfig, 'presence')
  : null;
const presenceAuth = presenceApp ? firebase.auth(presenceApp) : null;
const presenceDb = presenceApp ? firebase.database(presenceApp) : null;

const hasAnalyticsSdk = firebase.analytics
  && typeof firebase.analytics.isSupported === 'function';
if (firebaseConfig.measurementId && !hasAnalyticsSdk) {
  console.error('Firebase Analytics SDK is unavailable; analytics is disabled.');
}
const analyticsReady = firebaseConfig.measurementId && hasAnalyticsSdk
  ? firebase.analytics.isSupported()
    .then(supported => {
      if (!supported) {
        console.warn('Firebase Analytics is unsupported in this browser.');
        return null;
      }
      return firebase.analytics(app);
    })
    .catch(error => {
      console.error('Firebase Analytics initialization failed:', error);
      return null;
    })
  : Promise.resolve(null);

function trackPageView(page) {
  analyticsReady.then(analytics => {
    if (!analytics) return;

    try {
      analytics.logEvent('page_view', {
        page_title: document.title,
        page_location: `${window.location.origin}${window.location.pathname}#${page}`,
        page_path: `${window.location.pathname}#${page}`
      });
    } catch (error) {
      console.error('Firebase Analytics page view failed:', error);
    }
  });
}

function startPresenceTracking() {
  if (!presenceAuth || !presenceDb) return;

  presenceAuth.signInAnonymously().then(({ user }) => {
    const connectionRef = presenceDb.ref(`presence/${user.uid}`).push();
    const connectedRef = presenceDb.ref('.info/connected');

    connectedRef.on('value', snapshot => {
      if (snapshot.val() !== true) return;

      connectionRef.onDisconnect().remove()
        .then(() => connectionRef.set(true))
        .catch(error => console.error('Realtime Database presence write failed:', error));
    }, error => console.error('Realtime Database connection listener failed:', error));
  }).catch(error => console.error('Anonymous presence sign-in failed:', error));
}

// ── ADMIN EMAIL(S) ──────────────────────────────────
// Add the email(s) that should have admin access.
// These users can add/edit/delete companies.
const ADMIN_EMAILS = [
  "aryapratikunofficial@gmail.com",   // ← replace with your actual email
  "aryapratikofficial@gmail.com"  // add more admins here
];

function isAdmin(user) {
  return user && ADMIN_EMAILS.includes(user.email);
}
