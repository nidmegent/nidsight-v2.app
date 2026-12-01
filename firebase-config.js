
/* ========================================
   NidSight 2.0
   Firebase Configuration
======================================== */

import {
  initializeApp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

/* ========================================
   FIREBASE CONFIG
======================================== */

const firebaseConfig = {
  apiKey: "AIzaSyCrZSmWAeUyq0dBZZ3sQ4qSnu6g5mxX0yQ",
  authDomain: "nidsight2.firebaseapp.com",
  projectId: "nidsight2",
  storageBucket: "nidsight2.firebasestorage.app",
  messagingSenderId: "616006758485",
  appId: "1:616006758485:web:86e38989c9710adf8ae4dc"
};

/* ========================================
   INITIALIZE FIREBASE
======================================== */

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

/* ========================================
   EXPORT
======================================== */

export {
  app,
  auth,
  db
};
