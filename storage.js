// Storage layer: Firestore (if firebase-config.js is filled) else localStorage.
import { firebaseConfig } from './firebase-config.js';
const KEY = 'cardWallet.v1';
const empty = () => ({ cards: [], statements: [] });
const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;

const local = {
  mode: 'local',
  async init() { return true; },
  async load() { try { return JSON.parse(localStorage.getItem(KEY)) || empty(); } catch { return empty(); } },
  async save(d) { localStorage.setItem(KEY, JSON.stringify(d)); },
};

async function makeCloud() {
  const { initializeApp } = await import(B + 'firebase-app.js');
  const A = await import(B + 'firebase-auth.js');
  const F = await import(B + 'firebase-firestore.js');
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app), db = F.getFirestore(app);
  const ref = () => F.doc(db, 'users', auth.currentUser.uid, 'app', 'data');
  return {
    mode: 'cloud',
    init: () => new Promise(res => { const u = A.onAuthStateChanged(auth, x => { u(); res(!!x); }); }),
    signIn: async () => { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    signOut: async () => { await A.signOut(auth); },
    async load() {
      const s = await F.getDoc(ref());
      if (s.exists()) return { ...empty(), ...s.data() };
      try { const l = JSON.parse(localStorage.getItem(KEY)); if (l) return l; } catch {}
      return empty();
    },
    async save(d) { await F.setDoc(ref(), JSON.parse(JSON.stringify(d))); },
  };
}

export const storage = firebaseConfig.apiKey ? await makeCloud() : local;
