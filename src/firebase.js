// Import Firebase modules
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// ✅ Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyBlSbmeqgqd49aKd0MOd8-k_pkp5GXObSo",
  authDomain: "dryfruits-c501a.firebaseapp.com",
  projectId: "dryfruits-c501a",
  storageBucket: "dryfruits-c501a.firebasestorage.app",
  messagingSenderId: "716548790319",
  appId: "1:716548790319:web:4ecf85d73b5764363aceda",
  measurementId: "G-5M4SRRMXZ4",
};

// ✅ Initialize Firebase
const app = initializeApp(firebaseConfig);

// ✅ Initialize Firebase services
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const provider = new GoogleAuthProvider();

// ✅ Enable offline data (optional but useful for PWA or mobile experience)
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === "failed-precondition") {
    console.warn("⚠️ Offline persistence failed (multiple tabs open).");
  } else if (err.code === "unimplemented") {
    console.warn("❌ Offline persistence not supported by this browser.");
  } else {
    console.error("❌ Persistence error:", err.message);
  }
});

// ✅ Export Firebase services
export { app, auth, db, storage, provider };
