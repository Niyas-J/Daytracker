import { auth, db } from './firebase.js';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import {
    doc,
    setDoc,
    getDoc,
    collection,
    addDoc,
    query,
    where,
    onSnapshot,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

// DOM Elements
const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const authError = document.getElementById('auth-error');

// State
let currentUser = null;
let currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

// --- Auth Functions ---

window.switchAuthTab = (tab) => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('form').forEach(f => f.classList.add('hidden'));

    if (tab === 'login') {
        document.querySelector('.tab-btn:first-child').classList.add('active');
        loginForm.classList.remove('hidden');
    } else {
        document.querySelector('.tab-btn:last-child').classList.add('active');
        signupForm.classList.remove('hidden');
    }
    authError.textContent = '';
};

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const name = document.getElementById('signup-name').value;
    const displayName = document.getElementById('signup-display-name').value;

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Create user doc
        await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            fullName: name,
            displayName: displayName,
            email: email,
            role: 'pending', // Pending admin approval
            rankingOptIn: false,
            createdAt: new Date()
        });

        // Auth state listener handles redirection
    } catch (error) {
        authError.textContent = error.message;
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
        authError.textContent = error.message;
    }
});

window.logout = () => signOut(auth);

onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
        authSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        loadHabits();
        checkUserRole(user.uid);
    } else {
        authSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
    }
});

async function checkUserRole(uid) {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
        const userData = userDoc.data();
        if (userData.role === 'admin') {
            // Show admin link or redirect if on admin page
            // Not implemented in this file, separate admin.html
        }
        if (userData.role === 'pending') {
            alert("Your account is pending admin approval.");
        }
    }
}

// --- Navigation ---
window.showPage = (pageId) => {
    document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
    document.getElementById(`${pageId}-page`).classList.remove('hidden');
    if (pageId === 'rankings') loadRankings();
};

// --- Habit Logic ---

window.openHabitModal = () => document.getElementById('habit-modal').classList.remove('hidden');
window.closeHabitModal = () => document.getElementById('habit-modal').classList.add('hidden');

document.getElementById('habit-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('habit-name').value;
    const goal = document.getElementById('habit-goal').value;

    try {
        await addDoc(collection(db, "habits"), {
            uid: currentUser.uid,
            name: name,
            monthlyGoal: parseInt(goal),
            days: {}, // day number: boolean
            monthYear: currentMonth
        });
        closeHabitModal();
        document.getElementById('habit-form').reset();
    } catch (error) {
        console.error("Error adding habit: ", error);
    }
});

function loadHabits() {
    const q = query(collection(db, "habits"), where("uid", "==", currentUser.uid), where("monthYear", "==", currentMonth));

    onSnapshot(q, (snapshot) => {
        const habitsList = document.getElementById('habits-list');
        habitsList.innerHTML = '';

        snapshot.forEach((docSnapshot) => {
            const habit = docSnapshot.data();
            const habitId = docSnapshot.id;

            const card = document.createElement('div');
            card.className = 'habit-card';

            // Build header
            const header = document.createElement('div');
            header.className = 'habit-header';
            header.innerHTML = `<h3>${habit.name}</h3><span>Goal: ${Object.keys(habit.days || {}).length}/${habit.monthlyGoal}</span>`;

            // Build calendar grid
            const grid = document.createElement('div');
            grid.className = 'days-grid';

            // Simple 31 days display
            for (let i = 1; i <= 31; i++) {
                const dayDiv = document.createElement('div');
                dayDiv.className = `day-check ${habit.days && habit.days[i] ? 'completed' : ''}`;
                dayDiv.textContent = i;
                dayDiv.onclick = () => toggleDay(habitId, habit.days || {}, i);
                grid.appendChild(dayDiv);
            }

            card.appendChild(header);
            card.appendChild(grid);

            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.style.background = 'var(--danger-color)';
            deleteBtn.onclick = () => deleteHabit(habitId);
            card.appendChild(deleteBtn);

            habitsList.appendChild(card);
        });
    });
}

window.toggleDay = async (habitId, currentDays, day) => {
    const newDays = { ...currentDays };
    if (newDays[day]) {
        delete newDays[day];
    } else {
        newDays[day] = true;
    }

    await updateDoc(doc(db, "habits", habitId), {
        days: newDays
    });
};

window.deleteHabit = async (habitId) => {
    if (confirm("Delete this habit?")) {
        await deleteDoc(doc(db, "habits", habitId));
    }
};

// --- Settings ---
// For now mostly placeholders
window.saveReminderSettings = () => {
    const time = document.getElementById('reminder-time').value;
    if (Notification.permission !== "granted") {
        Notification.requestPermission();
    }
    localStorage.setItem('daytracker_reminder', time);
    alert('Reminder saved! (Note: Browser needs to be open)');
};

// --- Rankings Placeholder ---
async function loadRankings() {
    // Check opt-in
    const userDoc = await getDoc(doc(db, "users", currentUser.uid));
    if (!userDoc.data().rankingOptIn) {
        document.getElementById('rankings-list').innerHTML = '<p>You have not opted into rankings. Go to Settings.</p>';
        return;
    }
    // Real logic needs admin grouping. 
    document.getElementById('rankings-list').innerHTML = '<p>Rankings will appear here once you are added to a group by an Admin.</p>';
}
