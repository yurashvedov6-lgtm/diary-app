import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    deleteDoc,
    doc,
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Подставьте сюда ваш firebaseConfig из настроек веб-приложения в Firebase (diary-app-314c4)
const firebaseConfig = {
  apiKey: "AIzaSyDx-Aa_j3lJIWiQvrEPYIDmJJ_QqtZ_Pug",
  authDomain: "diary-app-314c4.firebaseapp.com",
  projectId: "diary-app-314c4",
  storageBucket: "diary-app-314c4.firebasestorage.app",
  messagingSenderId: "340131338745",
  appId: "1:340131338745:web:08812166956dfb35d24528"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Элементы авторизации
const authBar = document.getElementById('auth-bar');
const userEmailEl = document.getElementById('user-email');
const logoutBtn = document.getElementById('logout-btn');
const authForm = document.getElementById('auth-form');
const authEmailInput = document.getElementById('auth-email');
const authPasswordInput = document.getElementById('auth-password');
const loginBtn = document.getElementById('login-btn');
const authErrorEl = document.getElementById('auth-error');
const appContent = document.getElementById('app-content');

// Элементы заметок и поиска
const noteForm = document.getElementById('note-form');
const noteDateInput = document.getElementById('note-date');
const noteTitleInput = document.getElementById('note-title');
const noteTextInput = document.getElementById('note-text');

const searchDateInput = document.getElementById('search-date');
const searchTextInput = document.getElementById('search-text');
const resetSearchBtn = document.getElementById('reset-search');
const notesList = document.getElementById('notes-list');

// Сегодняшняя дата по умолчанию
noteDateInput.valueAsDate = new Date();

let notes = [];
let currentUser = null;
let unsubscribeNotes = null;

function showAuthError(message) {
    authErrorEl.textContent = message;
    authErrorEl.classList.remove('hidden');
}

function hideAuthError() {
    authErrorEl.textContent = '';
    authErrorEl.classList.add('hidden');
}

// Форматирование даты из ГГГГ-ММ-ДД в ДД.ММ.ГГГГ
function formatDate(dateString) {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}.${month}.${year}`;
}

// Защита от вставки HTML-тегов
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Отрисовка списка заметок с учетом фильтров
function renderNotes() {
    const filterDate = searchDateInput.value;
    const filterText = searchTextInput.value.trim().toLowerCase();

    const filteredNotes = notes.filter(note => {
        const matchesDate = !filterDate || note.date === filterDate;
        const matchesText = !filterText ||
            (note.title || '').toLowerCase().includes(filterText) ||
            (note.text || '').toLowerCase().includes(filterText);

        return matchesDate && matchesText;
    });

    // Сортируем по дате заметки (свежие сверху), при совпадении — по времени создания
    filteredNotes.sort((a, b) => {
        const dateDiff = new Date(b.date) - new Date(a.date);
        if (dateDiff !== 0) return dateDiff;
        return (b.createdAtMillis || 0) - (a.createdAtMillis || 0);
    });

    notesList.innerHTML = '';

    if (filteredNotes.length === 0) {
        notesList.innerHTML = '<div class="empty-message">Заметок не найдено</div>';
        return;
    }

    filteredNotes.forEach(note => {
        const noteEl = document.createElement('div');
        noteEl.className = 'note-item';

        noteEl.innerHTML = `
            <div class="note-header">
                <span class="note-date">${formatDate(note.date)}</span>
                <button type="button" class="btn-delete" data-id="${note.id}">Удалить</button>
            </div>
            <div class="note-title">${escapeHtml(note.title)}</div>
            <div class="note-text">${escapeHtml(note.text)}</div>
        `;

        noteEl.querySelector('.btn-delete').addEventListener('click', () => {
            deleteNote(note.id);
        });

        notesList.appendChild(noteEl);
    });
}

// Подписка на заметки текущего пользователя в Firestore
function subscribeToUserNotes(uid) {
    if (unsubscribeNotes) {
        unsubscribeNotes();
        unsubscribeNotes = null;
    }

    notesList.innerHTML = '<div class="empty-message">Загрузка заметок...</div>';

    const notesRef = collection(db, 'users', uid, 'notes');
    unsubscribeNotes = onSnapshot(
        notesRef,
        (snapshot) => {
            notes = snapshot.docs.map(docSnap => {
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    date: data.date || '',
                    title: data.title || '',
                    text: data.text || '',
                    createdAtMillis: data.createdAt?.toMillis ? data.createdAt.toMillis() : 0
                };
            });
            renderNotes();
        },
        (error) => {
            console.error('Ошибка чтения заметок:', error);
            notesList.innerHTML = '<div class="empty-message">Не удалось загрузить заметки из облака</div>';
        }
    );
}

// Вход по email и паролю
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideAuthError();

    const email = authEmailInput.value.trim();
    const password = authPasswordInput.value;

    loginBtn.disabled = true;
    loginBtn.textContent = 'Вход...';

    try {
        await signInWithEmailAndPassword(auth, email, password);
        authPasswordInput.value = '';
    } catch (error) {
        console.error('Ошибка входа:', error);
        showAuthError('Неверный email или пароль. Проверьте данные входа.');
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Войти';
    }
});

// Выход из аккаунта
logoutBtn.addEventListener('click', async () => {
    try {
        await signOut(auth);
    } catch (error) {
        console.error('Ошибка выхода:', error);
    }
});

// Следим за состоянием авторизации
onAuthStateChanged(auth, (user) => {
    currentUser = user;

    if (user) {
        hideAuthError();
        userEmailEl.textContent = user.email || 'Аккаунт активен';
        authBar.classList.remove('hidden');
        authForm.classList.add('hidden');
        appContent.classList.remove('hidden');
        subscribeToUserNotes(user.uid);
    } else {
        if (unsubscribeNotes) {
            unsubscribeNotes();
            unsubscribeNotes = null;
        }
        notes = [];
        notesList.innerHTML = '';
        userEmailEl.textContent = '';
        authBar.classList.add('hidden');
        appContent.classList.add('hidden');
        authForm.classList.remove('hidden');
    }
});

// Добавление новой заметки в Firestore
noteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;

    const dateVal = noteDateInput.value;
    const titleVal = noteTitleInput.value.trim();
    const textVal = noteTextInput.value.trim();

    if (!dateVal || !titleVal || !textVal) return;

    const submitBtn = noteForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Сохранение...';

    try {
        await addDoc(collection(db, 'users', currentUser.uid, 'notes'), {
            date: dateVal,
            title: titleVal,
            text: textVal,
            createdAt: serverTimestamp()
        });

        noteTitleInput.value = '';
        noteTextInput.value = '';
    } catch (error) {
        console.error('Ошибка сохранения заметки:', error);
        alert('Не удалось сохранить заметку в облако. Проверьте интернет-соединение.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Сохранить заметку';
    }
});

// Удаление заметки из Firestore
async function deleteNote(noteId) {
    if (!currentUser || !noteId) return;

    try {
        await deleteDoc(doc(db, 'users', currentUser.uid, 'notes', noteId));
    } catch (error) {
        console.error('Ошибка удаления заметки:', error);
        alert('Не удалось удалить заметку.');
    }
}

// События поиска
searchDateInput.addEventListener('input', renderNotes);
searchTextInput.addEventListener('input', renderNotes);

resetSearchBtn.addEventListener('click', () => {
    searchDateInput.value = '';
    searchTextInput.value = '';
    renderNotes();
});