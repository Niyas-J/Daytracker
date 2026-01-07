import { auth, db } from './firebase.js';
import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js";
import {
    doc,
    getDoc,
    collection,
    query,
    where,
    onSnapshot,
    updateDoc,
    addDoc
} from "https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js";

let currentUser = null;

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUser = user;
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists() && userDoc.data().role === 'admin') {
            loadPendingUsers();
            loadGroups();
        } else {
            alert("Access Denied: Admins Only");
            window.location.href = 'index.html';
        }
    } else {
        window.location.href = 'index.html';
    }
});

function loadPendingUsers() {
    const q = query(collection(db, "users"), where("role", "==", "pending"));

    onSnapshot(q, (snapshot) => {
        const list = document.getElementById('pending-list');
        list.innerHTML = '';

        if (snapshot.empty) list.innerHTML = '<p>No pending approvals.</p>';

        snapshot.forEach((docSnapshot) => {
            const userData = docSnapshot.data();
            const div = document.createElement('div');
            div.className = 'habit-card'; // Reuse style
            div.innerHTML = `
                <h3>${userData.displayName}</h3>
                <p>${userData.email}</p>
                <p>Full Name: ${userData.fullName}</p>
                <div style="margin-top: 10px; display: flex; gap: 10px;">
                    <button class="btn-primary" onclick="approveUser('${docSnapshot.id}')">Approve</button>
                    <button style="background: var(--danger-color)" onclick="rejectUser('${docSnapshot.id}')">Reject</button>
                </div>
            `;
            list.appendChild(div);
        });
    });
}

window.approveUser = async (uid) => {
    await updateDoc(doc(db, "users", uid), {
        role: 'user'
    });
};

function loadGroups() {
    // Placeholder for group management
    const q = collection(db, "ranking_groups");
    onSnapshot(q, (snapshot) => {
        const list = document.getElementById('groups-list');
        list.innerHTML = '';

        snapshot.forEach((docSnapshot) => {
            const group = docSnapshot.data();
            const div = document.createElement('div');
            div.className = 'habit-card';
            div.innerHTML = `<h3>${group.name}</h3><p>Members: ${group.members ? group.members.length : 0}</p>`;
            list.appendChild(div);
        });
    });
}

window.createGroup = async () => {
    const name = prompt("Enter group name:");
    if (name) {
        await addDoc(collection(db, "ranking_groups"), {
            name: name,
            members: [],
            isPrivate: true,
            createdBy: currentUser.uid
        });
    }
};
