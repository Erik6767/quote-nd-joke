const API_HOST = "dummyjson.com";
const API_RANDOM_URL = `https://${API_HOST}/quotes/random`;
const API_ALL_URL = `https://${API_HOST}/quotes?limit=0`;

const textEl = document.getElementById("text");
const authorEl = document.getElementById("author");
const newQuoteBtn = document.getElementById("new-quote");
const tweetLink = document.getElementById("tweet-quote");
const copyBtn = document.getElementById("copy-btn");
const favBtn = document.getElementById("fav-btn");
const openFavBtn = document.getElementById("open-favorites");
const closeFavBtn = document.getElementById("close-favorites");
const favModal = document.getElementById("favorites-modal");
const favListEl = document.getElementById("favorites-list");
const toastEl = document.getElementById("toast");

let allQuotes = [];
let currentQuote = null;

// Загружаем все цитаты для фильтрации по автору
async function loadAllQuotes() {
  try {
    const res = await fetch(API_ALL_URL);
    if (res.ok) {
      const data = await res.json();
      allQuotes = data.quotes || [];
    }
  } catch (err) {
    console.warn("Не удалось загрузить базу цитат для фильтра:", err);
  }
}

// Получить избранное из localStorage
function getFavorites() {
  return JSON.parse(localStorage.getItem("favoriteQuotes") || "[]");
}

// Сохранить избранное в localStorage
function saveFavorites(list) {
  localStorage.setItem("favoriteQuotes", JSON.stringify(list));
}

// Обновить состояние иконки сердечка
function updateFavButtonState() {
  if (!currentQuote) return;
  const favorites = getFavorites();
  const isSaved = favorites.some((item) => item.quote === currentQuote.quote);
  favBtn.classList.toggle("is-active", isSaved);
  favBtn.title = isSaved ? "Убрать из избранного" : "Добавить в избранное";
}

// Отобразить цитату на карточке
function renderQuote(quoteObj) {
  currentQuote = quoteObj;
  textEl.textContent = quoteObj.quote;
  authorEl.textContent = quoteObj.author;

  const tweetText = `"${quoteObj.quote}" — ${quoteObj.author}`;
  tweetLink.href = `https://twitter.com{encodeURIComponent(tweetText)}`;

  updateFavButtonState();
}

// Случайная цитата (общий режим)
async function getRandomQuote() {
  authorEl.classList.remove("is-filtered");

  try {
    const response = await fetch(API_RANDOM_URL);
    if (!response.ok) throw new Error("Ошибка сервера: " + response.status);
    const data = await response.json();
    renderQuote(data);
  } catch (error) {
    console.error(error);
    textEl.textContent = "Не удалось загрузить цитату. Попробуйте ещё раз.";
    authorEl.textContent = "";
  }
}

// Цитаты выбранного автора
function showNextAuthorQuote(authorName) {
  const authorQuotes = allQuotes.filter((q) => q.author === authorName);

  if (authorQuotes.length <= 1) {
    showToast(`Других цитат автора ${authorName} нет`);
    return;
  }

  const otherQuotes = authorQuotes.filter((q) => q.quote !== currentQuote?.quote);
  const pool = otherQuotes.length > 0 ? otherQuotes : authorQuotes;
  const nextQuote = pool[Math.floor(Math.random() * pool.length)];

  renderQuote(nextQuote);
}

// Всплывающее уведомление
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastEl._timer);
  toastEl._timer = setTimeout(() => toastEl.classList.remove("show"), 2000);
}

// Копирование текста в буфер
async function copyText(quote, author) {
  const formatted = `"${quote}" — ${author}`;
  try {
    await navigator.clipboard.writeText(formatted);
    showToast("Скопировано в буфер обмена");
  } catch {
    showToast("Не удалось скопировать");
  }
}

// Отрисовка списка избранных цитат в модальном окне
function renderFavoritesList() {
  const favorites = getFavorites();
  favListEl.innerHTML = "";

  if (favorites.length === 0) {
    favListEl.innerHTML = '<p class="empty-msg">Список избранного пока пуст</p>';
    return;
  }

  favorites.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "fav-item";
    card.innerHTML = `
      <p class="fav-item__quote">«${item.quote}»</p>
      <div class="fav-item__bottom">
        <span class="fav-item__author">${item.author}</span>
        <div class="fav-item__btns">
          <button class="fav-item__btn" data-action="copy">Копировать</button>
          <button class="fav-item__btn fav-item__btn--del" data-action="delete">Удалить</button>
        </div>
      </div>
    `;

    card.querySelector('[data-action="copy"]').addEventListener("click", () => {
      copyText(item.quote, item.author);
    });

    card.querySelector('[data-action="delete"]').addEventListener("click", () => {
      const updated = getFavorites().filter((_, i) => i !== index);
      saveFavorites(updated);
      renderFavoritesList();
      updateFavButtonState();
    });

    favListEl.appendChild(card);
  });
}

// --- События ---

// 1. Новая случайная цитата (сброс фильтра по автору)
newQuoteBtn.addEventListener("click", getRandomQuote);

// 2. Клик по автору — следующая цитата этого автора
authorEl.addEventListener("click", () => {
  const authorName = authorEl.textContent.trim();
  if (!authorName) return;
  authorEl.classList.add("is-filtered");
  showNextAuthorQuote(authorName);
});

// 3. Копировать текущую цитату
copyBtn.addEventListener("click", () => {
  if (!currentQuote) return;
  copyText(currentQuote.quote, currentQuote.author);
});

// 4. Добавить / удалить текущую цитату из избранного
favBtn.addEventListener("click", () => {
  if (!currentQuote) return;
  const favorites = getFavorites();
  const existsIndex = favorites.findIndex((item) => item.quote === currentQuote.quote);

  if (existsIndex !== -1) {
    favorites.splice(existsIndex, 1);
    saveFavorites(favorites);
    showToast("Удалено из избранного");
  } else {
    favorites.unshift({ quote: currentQuote.quote, author: currentQuote.author });
    saveFavorites(favorites);
    showToast("Добавлено в избранное");
  }

  updateFavButtonState();
});

// 5. Открытие и закрытие модального окна избранного
openFavBtn.addEventListener("click", () => {
  renderFavoritesList();
  favModal.classList.add("is-open");
});

closeFavBtn.addEventListener("click", () => {
  favModal.classList.remove("is-open");
});

favModal.addEventListener("click", (e) => {
  if (e.target === favModal) {
    favModal.classList.remove("is-open");
  }
});

// Запуск при загрузке страницы
loadAllQuotes();
getRandomQuote();
