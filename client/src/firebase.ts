import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAcZuloclsRa7XxWaHYXc8Dj8XZyQqWLyI",
  authDomain: "task-faad5.firebaseapp.com",
  projectId: "task-faad5",
  storageBucket: "task-faad5.firebasestorage.app",
  messagingSenderId: "130669888847",
  appId: "1:130669888847:web:867406f29aa349691d313a",
  measurementId: "G-F6CW60WBQM"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
