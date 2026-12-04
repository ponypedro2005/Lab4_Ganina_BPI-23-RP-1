'use strict';

const STORAGE_KEYS = {
  books: 'reading-list-books',
  filter: 'reading-list-filter',
  draft: 'reading-list-draft'
};

const VALID_FILTERS = ['all', 'unread', 'read'];
const form = document.getElementById('book-form');
const input = document.getElementById('book-input');
const list = document.getElementById('book-list');
const emptyState = document.getElementById('empty-state');
const count = document.getElementById('book-count');
const notice = document.getElementById('notice');
const filterButtons = document.querySelectorAll('.filter');

let books = loadBooks();
let activeFilter = loadFilter();

function isValidBook(item) {
  return item !== null &&
    typeof item === 'object' &&
    (typeof item.id === 'string' || typeof item.id === 'number') &&
    typeof item.title === 'string' &&
    item.title.trim().length > 0 &&
    typeof item.read === 'boolean';
}

function loadBooks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.books);
    if (saved === null) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isValidBook)) {
      throw new Error('Некорректная структура списка');
    }
    return parsed;
  } catch (error) {
    console.error('Не удалось восстановить список:', error);
    showNotice('Предупреждение: сохранённый список повреждён. Открыт пустой список.');
    return [];
  }
}

function loadFilter() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.filter);
    return VALID_FILTERS.includes(saved) ? saved : 'all';
  } catch (error) {
    console.error('Не удалось прочитать фильтр:', error);
    showNotice('Не удалось прочитать сохранённый фильтр. Выбран режим «Все».');
    return 'all';
  }
}

function saveBooks() {
  try {
    localStorage.setItem(STORAGE_KEYS.books, JSON.stringify(books));
  } catch (error) {
    console.error('Не удалось сохранить список:', error);
    showNotice('Не удалось сохранить данные в localStorage. Изменения пока доступны в памяти.');
  }
}

function saveFilter() {
  try {
    localStorage.setItem(STORAGE_KEYS.filter, activeFilter);
  } catch (error) {
    console.error('Не удалось сохранить фильтр:', error);
    showNotice('Не удалось сохранить фильтр. Он действует до закрытия страницы.');
  }
}

function saveDraft() {
  try {
    sessionStorage.setItem(STORAGE_KEYS.draft, input.value);
  } catch (error) {
    console.error('Не удалось сохранить черновик:', error);
    showNotice('Не удалось сохранить черновик в sessionStorage.');
  }
}

function restoreDraft() {
  try {
    const draft = sessionStorage.getItem(STORAGE_KEYS.draft);
    if (draft !== null) input.value = draft;
  } catch (error) {
    console.error('Не удалось восстановить черновик:', error);
    showNotice('Не удалось восстановить черновик из sessionStorage.');
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.draft);
  } catch (error) {
    console.error('Не удалось удалить черновик:', error);
  }
}

function showNotice(message) {
  notice.textContent = message;
}

function getVisibleBooks() {
  if (activeFilter === 'unread') return books.filter(book => !book.read);
  if (activeFilter === 'read') return books.filter(book => book.read);
  return books;
}

function render() {
  list.replaceChildren();
  const visibleBooks = getVisibleBooks();
  count.textContent = String(books.length);

  filterButtons.forEach(button => {
    const selected = button.dataset.filter === activeFilter;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });

  visibleBooks.forEach(book => {
    const item = document.createElement('li');
    item.className = `book-item${book.read ? ' is-read' : ''}`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'status-toggle';
    toggle.setAttribute('aria-label', book.read ? 'Отметить как непрочитанную' : 'Отметить как прочитанную');
    toggle.setAttribute('aria-pressed', String(book.read));
    const check = document.createElement('span');
    check.textContent = book.read ? '✓' : '';
    toggle.append(check);
    toggle.addEventListener('click', () => toggleBook(book.id));

    const title = document.createElement('span');
    title.className = 'book-title';
    title.textContent = book.title;

    const status = document.createElement('span');
    status.className = 'status-label';
    status.textContent = book.read ? 'Прочитано' : 'К прочтению';

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-button';
    remove.setAttribute('aria-label', `Удалить книгу: ${book.title}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => deleteBook(book.id));

    item.append(toggle, title, status, remove);
    list.append(item);
  });

  emptyState.hidden = visibleBooks.length !== 0;
  if (books.length > 0 && visibleBooks.length === 0) {
    emptyState.querySelector('h3').textContent = 'В этом разделе пока пусто';
    emptyState.querySelector('p').textContent = 'Выберите другой фильтр или измените статус книги.';
  } else {
    emptyState.querySelector('h3').textContent = 'Здесь пока пусто';
    emptyState.querySelector('p').textContent = 'Добавьте первую книгу — она появится в вашем списке.';
  }
}

function addBook(title) {
  books.push({
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    read: false
  });
  saveBooks();
  render();
}

function toggleBook(id) {
  books = books.map(book => book.id === id ? { ...book, read: !book.read } : book);
  saveBooks();
  render();
}

function deleteBook(id) {
  books = books.filter(book => book.id !== id);
  saveBooks();
  render();
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) {
    showNotice('Введите название книги. Пустое название добавить нельзя.');
    input.focus();
    return;
  }
  addBook(title);
  input.value = '';
  clearDraft();
  showNotice('');
  input.focus();
});

input.addEventListener('input', () => {
  saveDraft();
  if (notice.textContent) showNotice('');
});

filterButtons.forEach(button => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    saveFilter();
    render();
  });
});

restoreDraft();
render();
