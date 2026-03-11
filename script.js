const API_URL = 'http://localhost:5000/api';

// Google Sign-In Callback
function handleCredentialResponse(response) {
    const base64Url = response.credential.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    const userData = JSON.parse(jsonPayload);
    
    currentUser = {
        name: userData.name,
        email: userData.email,
        picture: userData.picture,
        id: userData.sub,
        source: 'google'
    };

    // Login to backend
    loginToBackend();
}

function loginAsGuest() {
    currentUser = {
        name: 'Guest User',
        email: 'guest_' + Date.now() + '@journal.local',
        picture: null,
        id: 'guest_' + Date.now(),
        source: 'guest'
    };

    // Login to backend
    loginToBackend();
}

async function loginToBackend() {
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: currentUser.id,
                name: currentUser.name,
                email: currentUser.email,
                picture: currentUser.picture,
                source: currentUser.source
            })
        });

        const data = await response.json();

        if (data.success) {
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            updateUserInfo();
            showCreateJournalScreen();
        } else {
            alert('Login failed: ' + data.error);
        }
    } catch (error) {
        console.error('Backend login error:', error);
        alert('Could not connect to server. Make sure backend is running on port 5000');
    }
}

function updateUserInfo() {
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userEmail').textContent = currentUser.email;
    document.getElementById('userNameInputField').value = currentUser.name;

    const userAvatar = document.getElementById('userAvatar');
    if (currentUser.picture) {
        userAvatar.innerHTML = `<img src="${currentUser.picture}" alt="Avatar">`;
    } else {
        const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
        userAvatar.innerHTML = `<span id="avatarInitial">${initials}</span>`;
    }
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        currentUser = null;
        currentJournal = null;
        localStorage.removeItem('currentUser');
        
        mainLoginScreen.classList.add('active');
        createJournalScreen.classList.remove('active');
        listScreen.classList.remove('active');
        journalScreen.classList.remove('active');

        if (window.google) {
            google.accounts.id.renderButton(
                document.getElementById('g_id_signin'),
                { theme: 'outline', size: 'large' }
            );
        }
    }
}

// DOM Elements
const mainLoginScreen = document.getElementById('mainLoginScreen');
const createJournalScreen = document.getElementById('createJournalScreen');
const listScreen = document.getElementById('listScreen');
const journalScreen = document.getElementById('journalScreen');
const booksWrapper = document.getElementById('booksWrapper');
const createNewBtn = document.getElementById('createNewBtn');
const logoutFromListBtn = document.getElementById('logoutFromListBtn');
const logoutFromJournalBtn = document.getElementById('logoutFromJournalBtn');
const journalNameInput = document.getElementById('journalNameInput');
const userNameInputField = document.getElementById('userNameInputField');
const createBtn = document.getElementById('createBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const exportBtn = document.getElementById('exportBtn');
const addMemberBtn = document.getElementById('addMemberBtn');
const newMemberInput = document.getElementById('newMemberInput');
const entryTextarea = document.getElementById('entryTextarea');
const sendBtn = document.getElementById('sendBtn');
const entriesList = document.getElementById('entriesList');
const journalTitle = document.getElementById('journalTitle');
const journalMembers = document.getElementById('journalMembers');
const membersList = document.getElementById('membersList');
const toggleSwitch = document.getElementById('toggleSwitch');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const dotsContainer = document.getElementById('dotsContainer');
const noJournalsMsg = document.getElementById('noJournalsMsg');
const carouselContainer = document.getElementById('carouselContainer');
const backFromJournalBtn = document.getElementById('backFromJournalBtn');

// State
let currentUser = null;
let currentJournal = null;
let allJournals = [];
let currentBookIndex = 0;

// Load user from localStorage
function loadUserFromStorage() {
    const stored = localStorage.getItem('currentUser');
    if (stored) {
        currentUser = JSON.parse(stored);
        updateUserInfo();
        showListScreen();
    }
}

// Event Listeners
journalNameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') userNameInputField.focus();
});
userNameInputField.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleCreateJournal();
});

createBtn.addEventListener('click', handleCreateJournal);
createNewBtn.addEventListener('click', showCreateJournalScreen);
logoutFromListBtn.addEventListener('click', handleLogout);
logoutFromJournalBtn.addEventListener('click', handleLogout);

settingsBtn.addEventListener('click', () => {
    settingsPanel.classList.toggle('active');
});

exportBtn.addEventListener('click', handleExport);
addMemberBtn.addEventListener('click', handleAddMember);
newMemberInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAddMember();
});

sendBtn.addEventListener('click', handleAddEntry);
entryTextarea.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        handleAddEntry();
    }
});

prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentBookIndex > 0) {
        currentBookIndex--;
        updateCarousel();
    }
});

nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentBookIndex < allJournals.length - 1) {
        currentBookIndex++;
        updateCarousel();
    }
});

backFromJournalBtn.addEventListener('click', showListScreen);

// Dark Mode Toggle
toggleSwitch.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    toggleSwitch.classList.toggle('active');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
});

// Load dark mode preference
function loadDarkModePreference() {
    const isDarkMode = localStorage.getItem('darkMode') === 'true';
    if (isDarkMode) {
        document.body.classList.add('dark-mode');
        toggleSwitch.classList.add('active');
    }
}

// Screen Navigation Functions
function showCreateJournalScreen() {
    mainLoginScreen.classList.remove('active');
    createJournalScreen.classList.add('active');
    listScreen.classList.remove('active');
    journalScreen.classList.remove('active');
}

function showListScreen() {
    mainLoginScreen.classList.remove('active');
    createJournalScreen.classList.remove('active');
    listScreen.classList.add('active');
    journalScreen.classList.remove('active');
    loadJournals();
}

// ==================== API FUNCTIONS ====================

async function loadJournals() {
    if (!currentUser) return;

    try {
        const response = await fetch(`${API_URL}/journals?userId=${currentUser.id}`);
        const data = await response.json();

        if (data.success) {
            allJournals = data.journals;
            currentBookIndex = 0;
            renderCarousel();
        } else {
            console.error('Error loading journals:', data.error);
        }
    } catch (error) {
        console.error('Load journals error:', error);
    }
}

function renderCarousel() {
    booksWrapper.innerHTML = '';
    dotsContainer.innerHTML = '';

    if (allJournals.length === 0) {
        carouselContainer.style.display = 'none';
        noJournalsMsg.style.display = 'flex';
        return;
    }

    carouselContainer.style.display = 'flex';
    noJournalsMsg.style.display = 'none';

    allJournals.forEach((journal, index) => {
        const book = document.createElement('div');
        book.className = 'book';
        
        if (index === currentBookIndex) {
            book.classList.add('active');
        } else if (index === currentBookIndex - 1) {
            book.classList.add('prev');
        } else if (index === currentBookIndex - 2) {
            book.classList.add('prev-prev');
        } else if (index === currentBookIndex + 1) {
            book.classList.add('next');
        } else if (index === currentBookIndex + 2) {
            book.classList.add('next-next');
        } else {
            book.classList.add('hidden');
        }

        const entryCount = journal.entryCount || 0;
        book.innerHTML = `
            <div class="book-inner">
                <div class="book-cover">
                    <button class="book-delete-btn" onclick="deleteJournal(event, '${journal.id}')">✕</button>
                    <div class="book-icon">📖</div>
                    <div class="book-title">${escapeHtml(journal.name)}</div>
                    <div class="book-info">${escapeHtml(journal.members[0]?.name || 'Unknown')}</div>
                    <div class="book-date">${formatDate(journal.createdAt)}</div>
                    <div class="book-entries">${entryCount} ${entryCount === 1 ? 'entry' : 'entries'}</div>
                </div>
            </div>
        `;
        
        book.addEventListener('click', () => {
            openJournal(journal.id);
        });

        booksWrapper.appendChild(book);
    });

    allJournals.forEach((_, index) => {
        const dot = document.createElement('div');
        dot.className = 'dot';
        if (index === currentBookIndex) {
            dot.classList.add('active');
        }
        dot.addEventListener('click', () => {
            currentBookIndex = index;
            updateCarousel();
        });
        dotsContainer.appendChild(dot);
    });

    updateCarousel();
}

function updateCarousel() {
    prevBtn.disabled = currentBookIndex === 0;
    nextBtn.disabled = currentBookIndex === allJournals.length - 1;

    const books = document.querySelectorAll('.book');
    books.forEach((book, index) => {
        book.classList.remove('active', 'prev', 'prev-prev', 'next', 'next-next', 'hidden');
        
        if (index === currentBookIndex) {
            book.classList.add('active');
        } else if (index === currentBookIndex - 1) {
            book.classList.add('prev');
        } else if (index === currentBookIndex - 2) {
            book.classList.add('prev-prev');
        } else if (index === currentBookIndex + 1) {
            book.classList.add('next');
        } else if (index === currentBookIndex + 2) {
            book.classList.add('next-next');
        } else {
            book.classList.add('hidden');
        }
    });

    const dots = document.querySelectorAll('.dot');
    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === currentBookIndex);
    });
}

async function openJournal(journalId) {
    try {
        const response = await fetch(`${API_URL}/journal/${journalId}?userId=${currentUser.id}`);
        const data = await response.json();

        if (data.success) {
            currentJournal = data.journal;
            listScreen.classList.remove('active');
            journalScreen.classList.add('active');

            updateJournalHeader();
            updateMembersList();
            renderEntries();
            settingsPanel.classList.remove('active');
        } else {
            alert('Error opening journal: ' + data.error);
        }
    } catch (error) {
        console.error('Open journal error:', error);
    }
}

async function handleCreateJournal() {
    const journalName = journalNameInput.value.trim();
    const userName = userNameInputField.value.trim();

    if (!journalName || !userName) {
        alert('Please fill in all fields');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/journal/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: currentUser.id,
                name: journalName,
                members: [{ id: currentUser.id, name: userName }]
            })
        });

        const data = await response.json();

        if (data.success) {
            currentJournal = data.journal;
            createJournalScreen.classList.remove('active');
            journalScreen.classList.add('active');

            updateJournalHeader();
            updateMembersList();
            renderEntries();

            journalNameInput.value = '';
        } else {
            alert('Error creating journal: ' + data.error);
        }
    } catch (error) {
        console.error('Create journal error:', error);
    }
}

async function handleAddEntry() {
    const content = entryTextarea.value.trim();

    if (!content) return;

    const entry = {
        id: Date.now().toString(),
        author: currentJournal.members.find(m => m.id === currentUser.id)?.name || 'Unknown',
        authorId: currentUser.id,
        content: content,
        timestamp: new Date().toISOString()
    };

    try {
        const response = await fetch(`${API_URL}/entry/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                journalId: currentJournal._id,
                userId: currentUser.id,
                entry
            })
        });

        const data = await response.json();

        if (data.success) {
            currentJournal.entries.push(entry);
            entryTextarea.value = '';
            renderEntries();
        } else {
            alert('Error adding entry: ' + data.error);
        }
    } catch (error) {
        console.error('Add entry error:', error);
    }
}

async function handleAddMember() {
    const memberName = newMemberInput.value.trim();

    if (!memberName) return;

    const newMember = {
        id: 'user_' + Date.now(),
        name: memberName
    };

    try {
        const response = await fetch(`${API_URL}/journal/member/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                journalId: currentJournal._id,
                userId: currentUser.id,
                member: newMember
            })
        });

        const data = await response.json();

        if (data.success) {
            currentJournal.members.push(newMember);
            newMemberInput.value = '';
            updateMembersList();
        } else {
            alert('Error adding member: ' + data.error);
        }
    } catch (error) {
        console.error('Add member error:', error);
    }
}

function deleteEntry(event, entryId) {
    event.stopPropagation();
    const entry = currentJournal.entries.find(e => e.id === entryId);

    if (!entry || entry.authorId !== currentUser.id) return;

    if (confirm('Delete this entry?')) {
        (async () => {
            try {
                const response = await fetch(`${API_URL}/entry/${entryId}?journalId=${currentJournal._id}&userId=${currentUser.id}`, {
                    method: 'DELETE'
                });

                const data = await response.json();

                if (data.success) {
                    currentJournal.entries = currentJournal.entries.filter(e => e.id !== entryId);
                    renderEntries();
                } else {
                    alert('Error deleting entry: ' + data.error);
                }
            } catch (error) {
                console.error('Delete entry error:', error);
            }
        })();
    }
}

async function deleteJournal(event, journalId) {
    event.stopPropagation();
    
    if (!confirm('Are you sure you want to delete this journal? This cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/journal/${journalId}?userId=${currentUser.id}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            loadJournals();
        } else {
            alert('Error deleting journal: ' + data.error);
        }
    } catch (error) {
        console.error('Delete journal error:', error);
    }
}

function handleExport() {
    const dataStr = JSON.stringify(currentJournal, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `journal-${currentJournal._id}.json`;
    link.click();
}

function updateJournalHeader() {
    journalTitle.textContent = currentJournal.name;
    const memberCount = currentJournal.members.length;
    journalMembers.textContent = `with ${memberCount} ${memberCount === 1 ? 'person' : 'people'}`;
}

function updateMembersList() {
    membersList.innerHTML = '';
    currentJournal.members.forEach(member => {
        const memberDiv = document.createElement('div');
        memberDiv.className = 'member-item';
        memberDiv.innerHTML = `
            <span>${escapeHtml(member.name)}</span>
            ${member.id === currentUser.id ? '<span class="member-label">(you)</span>' : ''}
        `;
        membersList.appendChild(memberDiv);
    });
}

function renderEntries() {
    if (currentJournal.entries.length === 0) {
        entriesList.innerHTML = '<div class="no-entries">No entries yet. Start journaling together.</div>';
        return;
    }

    entriesList.innerHTML = currentJournal.entries
        .map(entry => `
            <div class="entry">
                <div class="entry-header">
                    <div class="entry-meta">
                        <span class="entry-author">${escapeHtml(entry.author)}</span>
                        <time class="entry-time">${formatDate(entry.timestamp)}</time>
                    </div>
                    ${entry.authorId === currentUser.id ? `
                        <button class="entry-delete" onclick="deleteEntry(event, '${entry.id}')">✕</button>
                    ` : ''}
                </div>
                <p class="entry-content">${escapeHtml(entry.content)}</p>
            </div>
        `)
        .join('');
}

function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize
loadDarkModePreference();
loadUserFromStorage();

// Initialize Google Sign-In
window.onload = function() {
    if (window.google) {
        google.accounts.id.initialize({
            client_id: '801910631333-ijhf9apdp525nt5qo46e4kq6dldulbe4.apps.googleusercontent.com',
            callback: handleCredentialResponse
        });
        google.accounts.id.renderButton(
            document.getElementById('g_id_signin'),
            { theme: 'outline', size: 'large' }
        );
    }
};
