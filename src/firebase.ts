import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD0TA7coZbvusJcVnvJ4Pq7FHER15Kcf3Y",
  authDomain: "garagem-studio-atualizado.firebaseapp.com",
  projectId: "garagem-studio-atualizado",
  storageBucket: "garagem-studio-atualizado.firebasestorage.app",
  messagingSenderId: "117810408228",
  appId: "1:117810408228:web:d86eb35494c1b4cc0061b1",
  measurementId: "G-SPBGP6QHR1",
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const db = getFirestore(app);
