// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCZAzMEeXpUgTaELsDcCj096zUXTiew8N4",
    authDomain: "daytracker-86216.firebaseapp.com",
    projectId: "daytracker-86216",
    storageBucket: "daytracker-86216.firebasestorage.app",
    messagingSenderId: "451771200898",
    appId: "1:451771200898:web:1bfa426db314202e628b9b",
    measurementId: "G-TCHR06M2MF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
