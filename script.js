// Получаем элементы со страницы
const noteForm = document.getElementById('note-form');
const noteDateInput = document.getElementById('note-date');
const noteTitleInput = document.getElementById('note-title');
const noteTextInput = document.getElementById('note-text');

const searchDateInput = document.getElementById('search-date');
const searchTextInput = document.getElementById('search-text');
const resetSearchBtn = document.getElementById('reset-search');
const notesList = document.getElementById('notes-list');

// Устанавливаем сегодняшнюю дату по умолчанию в поле добавления
noteDateInput.valueAsDate = new Date();

// Загружаем заметки из localStorage
let notes = JSON.parse(localStorage.getItem('diary_notes')) || [];

// Сохранение в localStorage
function saveNotes() {
    localStorage.setItem('diary_notes', JSON.stringify(notes));
}

// Форматирование даты из ГГГГ-ММ-ДД в ДД.ММ.ГГГГ
function formatDate(dateString) {
    if (!dateString) return '';
    const [year, month, day] = dateString.split('-');
    return `${day}.${month}.${year}`;
}

// Отрисовка списка заметок с учетом фильтров
function renderNotes() {
    const filterDate = searchDateInput.value;
    const filterText = searchTextInput.value.trim().toLowerCase();

    // Фильтруем заметки по дате и по тексту
    const filteredNotes = notes.filter(note => {
        const matchesDate = !filterDate || note.date === filterDate;
        const matchesText = !filterText ||
            note.title.toLowerCase().includes(filterText) ||
            note.text.toLowerCase().includes(filterText);

        return matchesDate && matchesText;
    });

    // Сортируем по дате (свежие сверху)
    filteredNotes.sort((a, b) => new Date(b.date) - new Date(a.date));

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
                <button class="btn-delete" onclick="deleteNote(${note.id})">Удалить</button>
            </div>
            <div class="note-title">${escapeHtml(note.title)}</div>
            <div class="note-text">${escapeHtml(note.text)}</div>
        `;

        notesList.appendChild(noteEl);
    });
}

// Защита от вставки HTML-тегов в текст
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Добавление новой заметки
noteForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const newNote = {
        id: Date.now(),
        date: noteDateInput.value,
        title: noteTitleInput.value.trim(),
        text: noteTextInput.value.trim()
    };

    notes.push(newNote);
    saveNotes();
    renderNotes();

    // Очищаем поля заголовка и текста, оставляя дату
    noteTitleInput.value = '';
    noteTextInput.value = '';
});

// Удаление заметки
window.deleteNote = function(id) {
    notes = notes.filter(note => note.id !== id);
    saveNotes();
    renderNotes();
};

// События поиска при выборе даты или вводе текста
searchDateInput.addEventListener('input', renderNotes);
searchTextInput.addEventListener('input', renderNotes);

// Кнопка сброса поиска
resetSearchBtn.addEventListener('click', () => {
    searchDateInput.value = '';
    searchTextInput.value = '';
    renderNotes();
});

// Первичная отрисовка при загрузке страницы
renderNotes(); 