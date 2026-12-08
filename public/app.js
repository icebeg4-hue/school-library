const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const palette = [
  ["#497c61", "#284d3d"], ["#c18a50", "#805631"], ["#6c7d91", "#3b4e60"],
  ["#ad766a", "#784943"], ["#859963", "#4b633f"], ["#9182a2", "#5a506c"],
];
const copy = {
  uz: {
    navBooks: "Kitoblar", navAudio: "Audio", navMarathon: "Marathon", navRanking: "Reyting", navOrders: "Buyurtmalarim", navProfile: "Profil",
    marathonEyebrow: "O‘QISH SARLASHUVI", marathonSoon: "Marathon tez orada boshlanadi.", marathonComingTitle: "Marathon tayyorlanmoqda", marathonComingText: "Kutubxonachi 5 kitoblik saralashni boshlaganda shu yerda ko‘rinadi.",
    rankingEyebrow: "ENG FAOL KITOBXONLAR", rankingSoon: "Natijalar tez kunda e’lon qilinadi.", rankingComingTitle: "Reyting tayyorlanmoqda", rankingComingText: "Quiz natijalari tasdiqlangach, eng faol o‘quvchilar ko‘rinadi.",
    adminPanel: "Admin paneli", logout: "Chiqish", welcomeKicker: "Bugun nimani o'qiymiz?",
    heroTitle: "Yangi olamlar<br>bir sahifadan boshlanadi.", heroText: "Kutubxonadagi kitoblarni ko'ring, yoqqanini tanlang va o'qish muddatini belgilang.",
    exploreBooks: "Kitoblarni ko'rish", catalogEyebrow: "KUTUBXONA JAVONI", catalogTitle: "O'zingizga mos kitob toping",
    searchPlaceholder: "Kitob yoki muallifni qidiring", audioOnly: "Audio kitoblar", emptyBooksTitle: "Bu yerda hozircha kitob yo'q",
    emptyBooksText: "Qidiruvni o'zgartiring yoki kutubxonachi yangi kitob qo'shishini kuting.",
    audioEyebrow: "TINGLANG VA TASAVVUR QILING", audioLead: "O'qishga qulay vaqt bo'lmasa, tinglash uchun tanlang.",
    emptyAudioTitle: "Audio kitoblar hali yo'q", emptyAudioText: "Yangi audio asarlar qo'shilganda shu yerda ko'rinadi.",
    ordersEyebrow: "O'QISH TARIXI", ordersLead: "Kitoblaringiz va qaytarish muddatlarini shu yerdan kuzating.",
    emptyOrdersTitle: "Hozircha buyurtma yo'q", emptyOrdersText: "Birinchi kitobingizni tanlang — o'qish sarguzashti shu yerdan boshlanadi.",
    browseCatalog: "Kitoblarni ko'rish", profileEyebrow: "SHAXSIY HUDUD", authWelcome: "Kitobxonlar safiga qo'shiling",
    authIntro: "Buyurtmalaringizni kuzatish va yangi kitoblarni olish uchun hisobingizga kiring.",
    authNote: "Ro'yxatdan o'tish bir daqiqadan kam vaqt oladi.", login: "Kirish", register: "Ro'yxatdan o'tish",
    phoneLabel: "Telefon raqami", passwordLabel: "Parol", staySigned: "Meni eslab qol",
    fullName: "To'liq ism", gradeLabel: "Sinf (ixtiyoriy)", passwordStrength: "Parol mustahkamligi",
    confirmPassword: "Parolni tasdiqlang", createAccount: "Hisob yaratish", downloadApp: "Yuklab olish",
    downloadMeta: "Ilova · 1.0 versiya", installEyebrow: "BOSH EKRANGA QO'SHING",
    installTitle: "Kitobxona doim yoningizda", installText: "Safari menyusini oching, so'ng “Bosh ekranga qo'shish”ni tanlang.",
    shareStep: "Ulashish tugmasini bosing", homeStep: "“Bosh ekranga qo'shish”ni tanlang",
    details: "Batafsil", borrow: "Buyurtma berish", chooseDays: "O'qish kunlari", placeOrder: "Buyurtmani yuborish",
    signInToOrder: "Buyurtma berish uchun hisobingizga kiring.", by: "Muallif:", audioLabel: "Audio kitob",
    noAudio: "Audio mavjud emas", available: "Kutubxonada mavjud", ordered: "Buyurtmangiz yuborildi",
    loginSuccess: "Xush kelibsiz!", registerSuccess: "Hisobingiz yaratildi", loggedOut: "Hisobdan chiqdingiz",
    invalidPhone: "Telefon raqamini +998 90 123 45 67 ko'rinishida kiriting.",
    passwordMismatch: "Parollar mos kelmadi.", passwordMin: "Parol kamida 6 ta belgidan iborat bo'lishi kerak.",
    downloadUnavailable: "Brauzer hozir PWA o‘rnatishni qo‘llamaydi.", downloadSize: "Ilova · {version}",
    requestTooLarge: "So‘rov hajmi hosting limitidan oshdi. Kitobni media fayllarisiz qo‘shing yoki Vercel Blob’ni ulang.",
    loginRequired: "Buyurtma berish uchun avval hisobingizga kiring.", statusNew: "Yangi", statusTaken: "Olingan",
    statusReturned: "Qaytarilgan", dueToday: "Bugun qaytarish kerak", daysLeft: "{days} kun qoldi",
    overdue: "{days} kun kechikdi", returnDate: "Qaytarish muddati", orderDate: "Buyurtma sanasi",
    categoryAll: "Barchasi", downloadIos: "iPhone yoki iPad uchun", registeredAs: "Hisobingiz",
    greeting: "Assalomu alaykum", studentBooks: "Kitobxon", adminLoginError: "Kirish ma'lumotlari noto'g'ri.",
    returned: "Qaytarildi", markReturned: "Qaytarildi", deleteBook: "O'chirish", bookAdded: "Kitob qo'shildi",
    bookAddedText: "Kitob qo'shildi. Matnli o'qish tayyor.", bookAddedScanned: "Kitob qo'shildi. PDF matni ajratilmadi; sahifalar rasm ko'rinishida o'qiladi.",
    pdfUploading: "PDF yuklanmoqda…", pdfProcessing: "PDF matni tayyorlanmoqda…",
    deleteConfirm: "Bu kitobni o'chirasizmi?", orderExport: "Buyurtmalar", outOfStock: "Hozircha mavjud emas",
    copiesLeft: "Nusxalar: {available}/{copies}", takeBook: "Olib ketildi", students: "O'quvchilar",
    totalBooks: "Jami kitob", activeOrders: "Faol buyurtma", overdueCount: "Muddati o'tgan", registeredStudents: "O'quvchilar",
    loadMore: "Ko'proq ko'rish",
  },
  en: {
    navBooks: "Books", navAudio: "Audio", navMarathon: "Marathon", navRanking: "Ranking", navOrders: "My orders", navProfile: "Profile", adminPanel: "Admin panel", logout: "Log out",
    marathonEyebrow: "READING CHALLENGE", marathonSoon: "The marathon is coming soon.", marathonComingTitle: "Marathon in preparation", marathonComingText: "It will appear here when the librarian starts the five-book challenge.",
    rankingEyebrow: "TOP READERS", rankingSoon: "Results are coming soon.", rankingComingTitle: "Ranking in preparation", rankingComingText: "Active readers will appear after quiz results are confirmed.",
    welcomeKicker: "What shall we read today?", heroTitle: "New worlds begin<br>on a single page.", heroText: "Explore the library, choose a book, and set your reading days.",
    exploreBooks: "Browse books", catalogEyebrow: "THE LIBRARY SHELF", catalogTitle: "Find a book for you", searchPlaceholder: "Search by title or author",
    audioOnly: "Audio books", emptyBooksTitle: "No books here yet", emptyBooksText: "Try another search or check back when the librarian adds new books.",
    audioEyebrow: "LISTEN AND IMAGINE", audioLead: "Choose an audio book for the moments when reading isn't convenient.",
    emptyAudioTitle: "No audio books yet", emptyAudioText: "New recordings will appear here.",
    ordersEyebrow: "YOUR READING HISTORY", ordersLead: "Keep track of your books and their return dates.",
    emptyOrdersTitle: "No orders yet", emptyOrdersText: "Choose your first book and start a new reading adventure.",
    browseCatalog: "Browse books", profileEyebrow: "YOUR ACCOUNT", authWelcome: "Join our readers",
    authIntro: "Sign in to track your orders and borrow new books.", authNote: "Registration takes less than a minute.",
    login: "Log in", register: "Create account", phoneLabel: "Phone number", passwordLabel: "Password", staySigned: "Keep me signed in",
    fullName: "Full name", gradeLabel: "Grade (optional)", passwordStrength: "Password strength",
    confirmPassword: "Confirm password", createAccount: "Create account", downloadApp: "Download app", downloadMeta: "App · version 1.0",
    installEyebrow: "ADD TO YOUR HOME SCREEN", installTitle: "The library, always close by",
    installText: "Open the Safari menu, then choose “Add to Home Screen”.", shareStep: "Tap the Share button",
    homeStep: "Choose “Add to Home Screen”", details: "Details", borrow: "Order this book", chooseDays: "Reading days",
    placeOrder: "Send order", signInToOrder: "Sign in to place an order.", by: "By:", audioLabel: "Audio book",
    noAudio: "No audio available", available: "Available in the library", ordered: "Your order has been sent",
    loginSuccess: "Welcome back!", registerSuccess: "Your account is ready", loggedOut: "You are signed out",
    invalidPhone: "Enter a phone number in the +998 90 123 45 67 format.", passwordMismatch: "Passwords do not match.",
    passwordMin: "Password must be at least 6 characters.",     downloadUnavailable: "This browser doesn't offer PWA installation right now.",
    downloadSize: "App · {version} · {size}", loginRequired: "Sign in before placing an order.",
    requestTooLarge: "The request exceeds the hosting limit. Add the book without media or connect Vercel Blob.",
    statusNew: "New", statusTaken: "Checked out", statusReturned: "Returned", dueToday: "Due today",
    daysLeft: "{days} days left", overdue: "{days} days overdue", returnDate: "Return by", orderDate: "Ordered",
    categoryAll: "All books", downloadIos: "For iPhone or iPad", registeredAs: "Your account",
    greeting: "Welcome", studentBooks: "Reader", adminLoginError: "The username or password is incorrect.",
    returned: "Returned", markReturned: "Returned", deleteBook: "Delete", bookAdded: "Book added",
    bookAddedText: "Book added. Text reader is ready.", bookAddedScanned: "Book added. No selectable PDF text; pages will be read as images.",
    pdfUploading: "Uploading PDF…", pdfProcessing: "Preparing PDF text…",
    deleteConfirm: "Delete this book?", orderExport: "Orders", outOfStock: "Currently unavailable",
    copiesLeft: "Copies: {available}/{copies}", takeBook: "Checked out", students: "Students",
    totalBooks: "Total books", activeOrders: "Active orders", overdueCount: "Overdue", registeredStudents: "Students",
    loadMore: "Load more",
  },
  ru: {
    navBooks: "Книги", navAudio: "Аудио", navMarathon: "Марафон", navRanking: "Рейтинг", navOrders: "Мои заказы", navProfile: "Профиль", adminPanel: "Панель админа", logout: "Выйти",
    marathonEyebrow: "ЧИТАТЕЛЬСКИЙ ВЫЗОВ", marathonSoon: "Марафон скоро начнётся.", marathonComingTitle: "Марафон готовится", marathonComingText: "Он появится здесь, когда библиотекарь начнёт марафон из пяти книг.",
    rankingEyebrow: "АКТИВНЫЕ ЧИТАТЕЛИ", rankingSoon: "Результаты появятся скоро.", rankingComingTitle: "Рейтинг готовится", rankingComingText: "Активные читатели появятся после подтверждения результатов викторин.",
    welcomeKicker: "Что будем читать сегодня?", heroTitle: "Новые миры начинаются<br>с одной страницы.", heroText: "Выбирайте книги библиотеки и указывайте срок чтения.",
    exploreBooks: "Смотреть книги", catalogEyebrow: "ПОЛКА БИБЛИОТЕКИ", catalogTitle: "Найдите свою книгу",
    searchPlaceholder: "Поиск по названию или автору", audioOnly: "Аудиокниги",
    emptyBooksTitle: "Пока здесь нет книг", emptyBooksText: "Измените запрос или загляните позже — библиотекарь добавит новые книги.",
    audioEyebrow: "СЛУШАЙТЕ И ПРЕДСТАВЛЯЙТЕ", audioLead: "Выберите аудиокнигу, когда читать неудобно.",
    emptyAudioTitle: "Аудиокниг пока нет", emptyAudioText: "Новые записи появятся здесь.",
    ordersEyebrow: "ИСТОРИЯ ЧТЕНИЯ", ordersLead: "Следите за книгами и сроками возврата.",
    emptyOrdersTitle: "Пока нет заказов", emptyOrdersText: "Выберите первую книгу — новое читательское приключение начинается здесь.",
    browseCatalog: "Смотреть книги", profileEyebrow: "ВАШ ПРОФИЛЬ", authWelcome: "Присоединяйтесь к читателям",
    authIntro: "Войдите, чтобы следить за заказами и брать новые книги.", authNote: "Регистрация займёт меньше минуты.",
    login: "Войти", register: "Регистрация", phoneLabel: "Номер телефона", passwordLabel: "Пароль", staySigned: "Запомнить меня",
    fullName: "Полное имя", gradeLabel: "Класс (необязательно)", passwordStrength: "Надёжность пароля",
    confirmPassword: "Подтвердите пароль", createAccount: "Создать аккаунт", downloadApp: "Скачать приложение",
    downloadMeta: "Приложение · версия 1.0", installEyebrow: "ДОБАВЬТЕ НА ГЛАВНЫЙ ЭКРАН",
    installTitle: "Библиотека всегда рядом", installText: "Откройте меню Safari и выберите «На экран Домой».",
    shareStep: "Нажмите кнопку «Поделиться»", homeStep: "Выберите «На экран Домой»",
    details: "Подробнее", borrow: "Заказать книгу", chooseDays: "Дней на чтение", placeOrder: "Отправить заказ",
    signInToOrder: "Войдите, чтобы оформить заказ.", by: "Автор:", audioLabel: "Аудиокнига",
    noAudio: "Аудио недоступно", available: "Есть в библиотеке", ordered: "Ваш заказ отправлен",
    loginSuccess: "С возвращением!", registerSuccess: "Аккаунт создан", loggedOut: "Вы вышли из аккаунта",
    invalidPhone: "Введите номер в формате +998 90 123 45 67.", passwordMismatch: "Пароли не совпадают.",
    passwordMin: "Пароль должен содержать не менее 6 символов.",     downloadUnavailable: "Этот браузер сейчас не предлагает установку PWA.",
    downloadSize: "Приложение · {version} · {size}", loginRequired: "Войдите, чтобы оформить заказ.",
    requestTooLarge: "Размер запроса превышает лимит хостинга. Добавьте книгу без файлов или подключите Vercel Blob.",
    statusNew: "Новый", statusTaken: "На руках", statusReturned: "Возвращена", dueToday: "Вернуть сегодня",
    daysLeft: "Осталось {days} дн.", overdue: "Просрочено на {days} дн.", returnDate: "Вернуть до", orderDate: "Заказан",
    categoryAll: "Все книги", downloadIos: "Для iPhone или iPad", registeredAs: "Ваш аккаунт",
    greeting: "Здравствуйте", studentBooks: "Читатель", adminLoginError: "Неверное имя пользователя или пароль.",
    returned: "Возвращена", markReturned: "Возвращена", deleteBook: "Удалить", bookAdded: "Книга добавлена",
    bookAddedText: "Книга добавлена. Текстовый режим готов.", bookAddedScanned: "Книга добавлена. Текст PDF не извлечён; страницы будут показаны как изображения.",
    pdfUploading: "Загрузка PDF…", pdfProcessing: "Подготовка текста PDF…",
    deleteConfirm: "Удалить эту книгу?", orderExport: "Заказы", outOfStock: "Пока нет в наличии",
    copiesLeft: "Экземпляры: {available}/{copies}", takeBook: "Выдана", students: "Ученики",
    totalBooks: "Всего книг", activeOrders: "Активные заказы", overdueCount: "Просрочено", registeredStudents: "Ученики",
    loadMore: "Показать ещё",
  },
};

const state = {
  books: [], orders: [], me: null, activeView: "books", currentBook: null,
  activeCategory: "all", audioOnly: false, language: localStorage.getItem("library-language") || "uz",
  installPrompt: null, downloadInfo: null, mediaStorage: "unknown", mediaStorageKnown: false, loadingBooks: true, adminTimer: null,
  bookOffset: 0, bookTotal: 0, pageSize: 16, categories: [], currentEditId: null, stats: null,
  quizBookId: null, marathonTimer: null,
};
const API_BASE_URL = window.Capacitor?.isNativePlatform?.()
  ? String(window.SCHOOL_LIBRARY_API_BASE_URL || "").replace(/\/+$/, "")
  : "";
const apiUrl = (url) => `${API_BASE_URL}${url}`;
const colors = palette;
const t = (key, vars = {}) => {
  let value = (copy[state.language] || copy.uz)[key] || copy.uz[key] || key;
  for (const [name, replacement] of Object.entries(vars)) value = value.replaceAll(`{${name}}`, replacement);
  return value;
};
function translateStatic() {
  document.documentElement.lang = state.language;
  $$("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $$("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  $("#languageSelect").value = state.language;
  renderBooks();
}
function toast(message, error = false) {
  const item = document.createElement("div");
  item.className = `toast${error ? " error" : ""}`;
  item.textContent = message;
  $("#toastRegion").append(item);
  window.setTimeout(() => item.remove(), 3400);
}
async function api(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const request = { ...options, headers, credentials: "include" };
  if (options.json) {
    request.body = JSON.stringify(options.json);
    headers.set("Content-Type", "application/json");
    request.method = options.method || "POST";
  }
  const response = await fetch(apiUrl(url), request);
  const data = await response.json().catch(() => ({}));
  if (response.status === 413) throw new Error(t("requestTooLarge"));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}
function make(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== null && text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function safeMediaUrl(url) {
  if (typeof url !== "string") return false;
  if (/^\/uploads\/[\w.-]+$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}
function mediaUrl(url) {
  return API_BASE_URL && typeof url === "string" && url.startsWith("/uploads/")
    ? `${API_BASE_URL}${url}`
    : url;
}
function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("998") ? `+${digits}` : (digits.length === 9 ? `+998${digits}` : "");
  return /^\+998\d{9}$/.test(normalized) ? normalized : "";
}
function showView(name) {
  if (name === "orders" && state.me?.role !== "student") {
    state.pendingView = "orders";
    name = "profile";
    setAuthTab("login");
    toast(t("loginRequired"));
  }
  if (name === "admin" && state.me?.role !== "admin") return;
  state.activeView = name;
  $$(".view").forEach((view) => view.classList.toggle("active", view.id === `${name}View`));
  $$("[data-view]").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
  if (name === "orders" && state.me?.role === "student") loadMyOrders();
  if (name === "books" || name === "audio") loadBooks(true);
  if (name === "marathon") loadPublicMarathon();
  if (name === "ranking") loadRanking("marathon");
}
function setAuthTab(tab) {
  const tabs = $(".auth-tabs");
  if (!tabs) return;
  tabs.dataset.active = tab;
  $$(".auth-tab").forEach((button) => {
    const active = button.dataset.authTab === tab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  $("#studentLoginForm").classList.toggle("hide", tab !== "login");
  $("#studentRegisterForm").classList.toggle("hide", tab !== "register");
}
function setAdminTab(tab) {
  $$(".admin-tab").forEach((button) => button.classList.toggle("active", button.dataset.adminTab === tab));
  $("#adminOrdersPane").classList.toggle("hide", tab !== "orders");
  $("#adminCatalogPane").classList.toggle("hide", tab !== "catalog");
  $("#adminQuizPane").classList.toggle("hide", tab !== "quiz");
  $("#adminMarathonPane").classList.toggle("hide", tab !== "marathon");
  $("#adminStudentsPane").classList.toggle("hide", tab !== "students");
  if (tab === "students") loadAdminStudents();
  if (tab === "quiz") loadQuizEditor();
  if (tab === "marathon") loadMarathonAdmin();
}
function categoryName(book) { return (book.category || "").trim() || (state.language === "en" ? "General" : state.language === "ru" ? "Разное" : "Boshqa"); }
function renderCategories() {
  const host = $("#categoryChips");
  host.replaceChildren();
  const categories = state.categories.length ? state.categories : [...new Set(state.books.map(categoryName))];
  const bookCategory = $("#addBookCategory");
  if (bookCategory) {
    const current = bookCategory.value;
    const suggestions = $("#genreSuggestions");
    suggestions.replaceChildren();
    ["Boshqa", ...categories.filter((category) => category !== "Boshqa")].forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      suggestions.append(option);
    });
    if (!bookCategory.value && categories.includes(current)) bookCategory.value = current;
  }
  if (categories.length < 2) return;
  const list = [["all", t("categoryAll")], ...categories.map((category) => [category, category])];
  list.forEach(([key, title]) => {
    const button = make("button", title, `category-chip${state.activeCategory === key ? " active" : ""}`);
    button.type = "button";
    button.onclick = () => { state.activeCategory = key; loadBooks(true); };
    host.append(button);
  });
}
function createBookCard(book, index) {
  const card = make("article", null, "book-card");
  card.style.animationDelay = `${Math.min(index, 7) * 45}ms`;
  const cover = make("button", null, "book-cover");
  cover.type = "button";
  cover.setAttribute("aria-label", `${t("details")}: ${book.title}`);
  const pair = colors[index % colors.length];
  if (safeMediaUrl(book.coverUrl)) {
    const image = make("img");
    image.src = mediaUrl(book.coverUrl);
    image.alt = `Muqova: ${book.title}`;
    image.loading = "lazy";
    cover.append(image);
  } else {
    const placeholder = make("span", book.title || "Kitob", "cover-placeholder");
    placeholder.style.setProperty("--cover-a", pair[0]);
    placeholder.style.setProperty("--cover-b", pair[1]);
    cover.append(placeholder);
  }
  cover.onclick = () => openBook(book);
  const info = make("div", null, "book-info");
  info.append(make("span", categoryName(book), "book-category"));
  info.append(make("h3", book.title, "book-title"));
  info.append(make("p", `${t("by")} ${book.author || ""}`, "book-author"));
  if (book.copies !== undefined) info.append(make("p", book.available > 0 ? t("copiesLeft", { available: String(book.available), copies: String(book.copies) }) : t("outOfStock"), `stock-note${book.available > 0 ? "" : " out-of-stock"}`));
  const action = make("button", null, "book-card-action");
  action.type = "button";
  action.append(make("span", t("details")), make("span", "↗"));
  action.onclick = () => openBook(book);
  info.append(action);
  card.append(cover, info);
  return card;
}
function filteredBooks(audio = false) {
  const query = $("#searchInput").value.trim().toLocaleLowerCase();
  return state.books.filter((book) => {
    const matchesText = `${book.title || ""} ${book.author || ""}`.toLocaleLowerCase().includes(query);
    const matchesCategory = state.activeCategory === "all" || categoryName(book) === state.activeCategory;
    const hasAudio = safeMediaUrl(book.audioUrl);
    return matchesText && matchesCategory && (!audio || hasAudio) && (!state.audioOnly || hasAudio);
  });
}
function renderBooks() {
  if (!$("#bookGrid")) return;
  renderCategories();
  const list = filteredBooks(false);
  const grid = $("#bookGrid");
  grid.replaceChildren();
  list.forEach((book, index) => grid.append(createBookCard(book, index)));
  $("#bookCount").textContent = state.loadingBooks ? "" : `${state.bookTotal} ${state.language === "en" ? "books" : state.language === "ru" ? "книг" : "kitob"}`;
  $("#bookEmpty").classList.toggle("hide", state.loadingBooks || list.length > 0);
  $("#audioFilter").setAttribute("aria-pressed", String(state.audioOnly));
  const audioBooks = filteredBooks(true);
  const audioGrid = $("#audioGrid");
  audioGrid.replaceChildren();
  audioBooks.forEach((book, index) => audioGrid.append(createBookCard(book, index)));
  $("#audioEmpty").classList.toggle("hide", audioBooks.length > 0);
  $("#loadMoreBooks").classList.toggle("hide", state.audioOnly || state.activeView === "audio" || state.books.length >= state.bookTotal);
}
async function loadBooks(reset = true) {
  if (reset) state.bookOffset = 0;
  state.loadingBooks = true;
  try {
    const query = new URLSearchParams({
      limit: String(state.pageSize),
      offset: String(state.bookOffset),
      search: $("#searchInput").value.trim(),
      category: state.activeCategory === "all" ? "" : state.activeCategory,
    });
    if (state.audioOnly || state.activeView === "audio") query.set("audioOnly", "1");
    const result = await api(`/api/books?${query}`);
    if (!Array.isArray(result.items)) throw new Error("The catalog response is invalid");
    state.books = reset ? result.items : state.books.concat(result.items);
    state.bookOffset = state.books.length;
    state.bookTotal = result.total;
    state.categories = await api("/api/books/categories");
  } catch (error) {
    if (reset) state.books = [];
    toast(error.message || "Kitoblarni yuklab bo'lmadi.", true);
  } finally {
    state.loadingBooks = false;
    renderBooks();
    renderAdmin();
  }
}
function openSheet() {
  $("#bookSheet").classList.add("open");
  $("#bookSheet").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeSheet() {
  $("#bookSheet").classList.remove("open");
  $("#bookSheet").setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  state.currentBook = null;
}
function openBook(book, orderAfterLogin = false) {
  state.currentBook = book;
  const root = $("#detailContent");
  root.replaceChildren();
  const pair = colors[state.books.indexOf(book) % colors.length] || colors[0];
  const layout = make("div", null, "detail-layout");
  const cover = make("div", null, "detail-cover");
  if (safeMediaUrl(book.coverUrl)) {
    const image = make("img");
    image.src = mediaUrl(book.coverUrl);
    image.alt = `Muqova: ${book.title}`;
    cover.append(image);
  } else {
    const placeholder = make("span", book.title || "Kitob", "cover-placeholder");
    placeholder.style.setProperty("--cover-a", pair[0]);
    placeholder.style.setProperty("--cover-b", pair[1]);
    cover.append(placeholder);
  }
  const meta = make("div", null, "detail-meta");
  meta.append(make("p", categoryName(book), "eyebrow"));
  meta.append(make("h2", book.title));
  meta.lastElementChild.id = "detailTitle";
  meta.append(make("p", `${t("by")} ${book.author || ""}`, "detail-author"));
  const isAvailable = book.available === undefined || book.available > 0;
  meta.append(make("p", isAvailable ? t("available") : t("outOfStock"), isAvailable ? "book-author" : "book-author out-of-stock"));
  layout.append(cover, meta);

  const panel = make("div", null, "detail-audio");
  if (safeMediaUrl(book.audioUrl)) {
    const audio = make("audio");
    audio.src = mediaUrl(book.audioUrl);
    audio.preload = "metadata";
    audio.className = "audio-source";
    audio.hidden = true;
    const controls = make("div", null, "audio-controls");
    const play = make("button", "▶", "play-toggle");
    play.type = "button";
    play.setAttribute("aria-label", "Play");
    const progress = make("input");
    progress.type = "range";
    progress.min = "0";
    progress.max = "100";
    progress.value = "0";
    progress.className = "audio-progress";
    const time = make("span", "0:00", "audio-time");
    const waveform = make("div", null, "waveform");
    for (let i = 0; i < 17; i += 1) waveform.append(make("i"));
    play.onclick = async () => {
      if (audio.paused) {
        try { await audio.play(); } catch { toast("Audio faylini ijro etib bo'lmadi.", true); }
      } else audio.pause();
    };
    audio.onplay = () => { play.textContent = "Ⅱ"; play.setAttribute("aria-label", "Pause"); waveform.classList.add("playing"); };
    audio.onpause = () => { play.textContent = "▶"; play.setAttribute("aria-label", "Play"); waveform.classList.remove("playing"); };
    audio.ontimeupdate = () => {
      progress.value = audio.duration ? String((audio.currentTime / audio.duration) * 100) : "0";
      time.textContent = formatTime(audio.currentTime);
    };
    progress.oninput = () => { if (audio.duration) audio.currentTime = (Number(progress.value) / 100) * audio.duration; };
    controls.append(play, progress, time);
    panel.append(make("span", t("audioLabel"), "book-category"), controls, waveform, audio);
  } else panel.append(make("p", t("noAudio"), "book-author"));

  const orderForm = make("form", null, "detail-order hide");
  orderForm.innerHTML = `<div class="order-identity"></div><label class="field"><span>${t("chooseDays")}</span><select name="days"></select></label><button class="button button-dark button-wide" type="submit">${t("placeOrder")}</button>`;
  const identity = $(".order-identity", orderForm);
  const daysSelect = $("select", orderForm);
  for (let i = 1; i <= 30; i += 1) {
    const option = make("option", `${i} ${state.language === "en" ? (i === 1 ? "day" : "days") : state.language === "ru" ? (i === 1 ? "день" : "дней") : "kun"}`);
    option.value = String(i);
    daysSelect.append(option);
  }
  const orderButton = make("button", t("borrow"), "button button-dark button-wide");
  orderButton.type = "button";
  orderButton.disabled = !isAvailable;
  if (!isAvailable) orderButton.textContent = t("outOfStock");
  orderButton.onclick = () => {
    if (state.me?.role !== "student") {
      state.pendingBookId = book.id;
      closeSheet();
      showView("profile");
      setAuthTab("login");
      toast(t("signInToOrder"));
      return;
    }
    identity.replaceChildren(make("strong", state.me.name), document.createTextNode(` · ${state.me.phone}`));
    orderForm.classList.remove("hide");
    orderButton.classList.add("hide");
    orderForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  orderForm.onsubmit = async (event) => {
    event.preventDefault();
    const submit = $("button[type=submit]", orderForm);
    submit.disabled = true;
    try {
      const result = await api("/api/reservations", { json: { bookId: book.id, days: Number(daysSelect.value) } });
      closeSheet();
      toast(result.queued ? "Navbatga qo‘shildingiz" : "Kitob band qilindi");
      if (state.activeView === "orders") loadMyOrders();
    } catch (error) { toast(error.message, true); }
    finally { submit.disabled = false; }
  };
  meta.append(orderButton);
  if (book.pageCount > 0) {
    const readButton = make("button", state.language === "en" ? "Read in app" : state.language === "ru" ? "Читать в приложении" : "Ilovada o‘qish", "button button-outline button-wide");
    readButton.type = "button";
    readButton.onclick = async () => {
      if (state.me?.role !== "student") {
        state.pendingBookId = book.id;
        closeSheet();
        showView("profile");
        setAuthTab("login");
        toast(t("loginRequired"));
        return;
      }
      try {
        await api(`/api/read/${encodeURIComponent(book.id)}/start`, { method: "POST" });
        window.location.assign(`/read/${encodeURIComponent(book.id)}`);
      } catch (error) { toast(error.message, true); }
    };
    meta.append(readButton);
  }
  const quizButton = make("button", state.language === "en" ? "I finished this book" : state.language === "ru" ? "Я закончил эту книгу" : "Bu kitobni tugatdim", "button button-outline button-wide");
  quizButton.type = "button";
  quizButton.onclick = () => openQuiz(book.id);
  meta.append(quizButton);
  root.append(layout, panel, orderForm);
  openSheet();
  if (orderAfterLogin && state.me?.role === "student") orderButton.click();
}
function formatTime(seconds) {
  const value = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}
function showModal(id) {
  const modal = $(id);
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  const input = $("input", modal);
  if (input) window.setTimeout(() => input.focus(), 70);
}
function closeModal(modal) {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  if (!$(".modal-backdrop.open") && !$("#bookSheet").classList.contains("open")) document.body.style.overflow = "";
}
async function loadDownloadInfo() {
  try {
    state.downloadInfo = await api("/api/app/availability");
    state.mediaStorage = state.downloadInfo.mediaStorage || "unknown";
    state.mediaStorageKnown = state.mediaStorage !== "unknown";
    $$("[data-download-meta]").forEach((node) => {
      node.textContent = state.downloadInfo.available
        ? t("downloadSize", { version: state.downloadInfo.version, size: formatBytes(state.downloadInfo.size) })
        : t("downloadMeta");
    });
  } catch {
    state.downloadInfo = { available: false };
    state.mediaStorage = "unknown";
    state.mediaStorageKnown = false;
  }
  updateMediaInputAvailability();
  const installed = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true || Boolean(window.Capacitor?.isNativePlatform?.());
  if (installed) $$("[data-download]").forEach((button) => button.classList.add("hide"));
}
function updateMediaInputAvailability() {
  const local = state.mediaStorage === "local";
  const cloud = state.mediaStorage === "vercel-blob";
  const ready = state.mediaStorageKnown;
  const privatePdf = state.downloadInfo?.pdfStorage === "vercel-private-blob";
  $$('input[name="cover"], input[name="audio"], input[name="pdf"]').forEach((input) => {
    const supported = ready && (input.name === "pdf" ? local || (cloud && privatePdf) : local || cloud);
    input.disabled = !supported;
    if (supported) input.removeAttribute("title");
    else input.title = !ready
      ? "Server sozlamalari aniqlanmoqda."
      : input.name === "pdf"
        ? "Vercel’da PDF yuklash uchun Private Blob ulanishi kerak."
        : "Rasm/audio yuklash uchun Vercel Blob ulanishi kerak.";
  });
  const message = !ready
    ? "Media sozlamasini aniqlab bo‘lmadi; kitobni media fayllarisiz qo‘shishingiz mumkin."
    : state.mediaStorage === "unavailable"
      ? "Vercel Blob ulanmagan. Kitobni media fayllarisiz qo‘shishingiz mumkin."
      : cloud
        ? privatePdf ? "Vercel Blob ulangan; PDF maxfiy saqlanadi va ruxsat bilan o‘qiladi." : "PDF uchun alohida Private Blob ulash kerak. Muqova va audio yuklash mumkin."
        : "";
  $$('[data-media-storage-notice]').forEach((node) => {
    node.textContent = message;
    node.classList.toggle("hide", !message);
  });
}
async function ensureMediaStorage() {
  if (!state.mediaStorageKnown) await loadDownloadInfo();
  return state.mediaStorageKnown ? state.mediaStorage : "unknown";
}
function formatBytes(bytes) {
  if (!bytes) return "PWA";
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
async function uploadMedia(file, type) {
  if (!window.schoolLibraryBlobUpload?.upload) throw new Error("Cloud upload is not ready. Refresh and try again.");
  const maximumBytes = type === "cover" ? 10 * 1024 * 1024 : type === "audio" ? 20 * 1024 * 1024 : 100 * 1024 * 1024;
  if (file.size > maximumBytes) {
    throw new Error(type === "cover" ? "Muqova hajmi 10 MB dan kichik bo‘lishi kerak." : type === "audio" ? "Audio fayl hajmi 20 MB dan kichik bo‘lishi kerak." : "PDF hajmi 100 MB dan oshmasligi kerak.");
  }
  const authorization = await api("/api/blob-upload-token", { method: "POST", json: { type } });
  return window.schoolLibraryBlobUpload.upload(`${type}/${file.name}`, file, {
    access: type === "pdf" ? "private" : "public",
    contentType: type === "pdf" ? "application/pdf" : (file.type || undefined),
    handleUploadUrl: apiUrl("/api/blob-upload"),
    clientPayload: type,
    headers: { "x-school-upload-token": authorization.token },
  });
}
function bookMetadata(fields) {
  const book = Object.fromEntries(fields.entries());
  book.category = String(fields.get("category") || "Boshqa").trim();
  book.description = String(fields.get("description") || "").trim();
  book.marathon = fields.has("marathon");
  book.readingDays = Number(fields.get("readingDays") || 30);
  for (const name of ["cover", "audio", "pdf", "newCategory"]) delete book[name];
  return book;
}
function setBookUploadStatus(form, message) {
  const status = $("[data-book-upload-status]", form);
  if (!status) return;
  status.textContent = message;
  status.classList.toggle("hide", !message);
}
async function discardUploadedMedia(urls) {
  for (const url of urls) {
    try { await api("/api/blob-delete", { method: "POST", json: { url } }); }
    catch (error) { console.error("Could not clean up an unused book upload:", error.message); }
  }
}
function isAndroid() { return /Android/i.test(navigator.userAgent) || Boolean(window.Capacitor?.getPlatform?.() === "android"); }
function isAppleMobile() { return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
async function downloadApp() {
  if (state.installPrompt) {
    state.installPrompt.prompt();
    await state.installPrompt.userChoice;
    state.installPrompt = null;
    return;
  }
  if (isAppleMobile()) { showModal("#iosInstallModal"); return; }
  toast(t("downloadUnavailable"));
}
async function setUser(user, successText) {
  state.me = user;
  $("#adminOpen").classList.toggle("hide", user?.role === "admin");
  $("#logoutButton").classList.toggle("hide", !user);
  $("#guestProfile").classList.toggle("hide", Boolean(user));
  $("#signedProfile").classList.toggle("hide", !user);
  document.body.classList.toggle("auth-locked", !user);
  if (user) {
    showView(user.role === "admin" ? "admin" : (state.pendingView || "books"));
    state.pendingView = null;
    if (user.role === "admin") {
      await Promise.all([loadAdminOrders(), loadAdminStats()]);
      clearInterval(state.adminTimer);
      state.adminTimer = setInterval(loadAdminOrders, 30000);
    } else {
      renderSignedProfile();
      if (state.pendingBookId) {
        const book = state.books.find((item) => item.id === state.pendingBookId);
        state.pendingBookId = null;
        if (book) openBook(book, true);
      }
    }
    if (successText) toast(successText);
  } else {
    clearInterval(state.adminTimer);
    state.orders = [];
    showView("books");
    if (successText) toast(successText);
  }
}
function renderSignedProfile() {
  if (!state.me) return;
  const root = $("#signedProfile");
  root.replaceChildren();
  const card = make("div", null, "signed-card");
  card.append(make("span", (state.me.name || "K").trim().charAt(0).toUpperCase(), "avatar"));
  const details = make("div");
  details.append(make("h2", `${t("greeting")}, ${state.me.name}`));
  details.append(make("p", `${state.me.phone}${state.me.grade ? ` · ${state.me.grade}` : ""}`));
  card.append(details);
  const actions = make("div", null, "signed-actions");
  const orders = make("button", t("navOrders"), "button button-outline");
  orders.onclick = () => showView("orders");
  const download = make("button", t("downloadApp"), "download-button");
  download.type = "button";
  download.dataset.download = "";
  download.innerHTML = `<span class="download-icon">📲</span><span>${t("downloadApp")}</span><span class="shine" aria-hidden="true"></span>`;
  download.onclick = downloadApp;
  actions.append(orders, download);
  root.append(card, actions);
  if (state.downloadInfo?.available) actions.append(make("small", t("downloadSize", { version: state.downloadInfo.version, size: formatBytes(state.downloadInfo.size) }), "download-meta"));
}
async function loadMyOrders() {
  if (state.me?.role !== "student") return;
  try {
    state.orders = await api("/api/reservations/mine");
    renderMyOrders();
  } catch (error) { toast(error.message, true); }
}
function renderMyOrders() {
  const root = $("#myOrders");
  root.replaceChildren();
  $("#ordersEmpty").classList.toggle("hide", state.orders.length > 0);
  state.orders.forEach((order) => {
    const card = make("article", null, "order-card");
    const info = make("div");
    info.append(make("h3", order.title));
    info.append(make("p", `${t("orderDate")}: ${formatDate(order.at)}`));
    const dueValue = order.status === "reserved" ? (order.pickupExpiresAt || order.at + 3 * 864e5) : (order.returnBy || (order.at + order.days * 864e5));
    const due = new Date(dueValue);
    const left = Math.ceil((due.getTime() - Date.now()) / 864e5);
    const late = order.status !== "returned" && left < 0;
    const dueText = order.status === "reserved" ? `Olib ketish muddati: ${formatDate(due)}`
      : order.status === "returned" ? `${t("returnDate")}: ${formatDate(due)}`
      : order.status === "expired" ? "Bron muddatidan o‘tgan"
      : order.status === "cancelled" ? "Bekor qilingan"
      : left < 0 ? t("overdue", { days: String(Math.abs(left)) }) : left === 0 ? t("dueToday") : t("daysLeft", { days: String(left) });
    info.append(make("p", dueText, "order-deadline"));
    const statusLabel = order.status === "reserved" ? "Bron qilingan"
      : order.status === "taken" ? "Olingan"
      : order.status === "returned" ? "Qaytarilgan"
      : order.status === "expired" ? "Muddati o‘tgan"
      : "Bekor qilingan";
    const badge = make("span", statusLabel, `status-badge${order.status === "returned" ? " returned" : order.status === "taken" ? " taken" : ""}${late ? " overdue" : ""}`);
    if (late) badge.textContent = t("overdue", { days: String(Math.abs(left)) });
    card.classList.toggle("overdue", late);
    card.append(info, badge);
    root.append(card);
  });
}
function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(state.language, { year: "numeric", month: "short", day: "numeric" }).format(date);
}
async function loadAdminOrders() {
  if (state.me?.role !== "admin") return;
  try {
    state.orders = await api("/api/reservations");
    renderAdmin();
  } catch (error) {
    if (error.message !== "Unauthorized") toast(error.message, true);
  }
}
async function loadAdminStats() {
  if (state.me?.role !== "admin") return;
  try {
    state.stats = await api("/api/admin/stats");
    renderAdminStats();
  } catch (error) { toast(error.message, true); }
}
function renderAdminStats() {
  if (!state.stats) return;
  const cards = [
    [t("totalBooks"), state.stats.totalBooks, "▤"],
    [t("activeOrders"), state.stats.activeOrders, "⌑"],
    [t("overdueCount"), state.stats.overdue, "◷"],
    [t("registeredStudents"), state.stats.students, "◉"],
    ["Marathon ishtirokchilari", state.stats.marathonParticipants || 0, "🏁"],
  ];
  const host = $("#adminStats");
  host.replaceChildren();
  cards.forEach(([label, total, symbol], index) => {
    const card = make("article", null, "stat-card");
    card.style.animationDelay = `${index * 55}ms`;
    card.append(make("span", symbol, "stat-symbol"));
    card.append(make("p", label, "stat-label"));
    const count = make("strong", "0", "stat-count");
    card.append(count);
    host.append(card);
    const started = performance.now();
    const duration = 550;
    const animate = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      count.textContent = String(Math.round(total * progress));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  });
  const values = state.stats.weeklyOrders || Array(7).fill(0);
  const max = Math.max(1, ...values);
  $("#weekTotal").textContent = String(values.reduce((sum, value) => sum + value, 0));
  const chart = $("#weeklyChart");
  chart.replaceChildren();
  values.forEach((value, index) => {
    const column = make("div", null, "chart-column");
    const count = make("span", String(value), "chart-value");
    const bar = make("i", null, "chart-bar");
    bar.style.height = `${Math.max(4, (value / max) * 62)}px`;
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    const label = make("small", new Intl.DateTimeFormat(state.language, { weekday: "short" }).format(day));
    column.append(count, bar, label);
    chart.append(column);
  });
}
async function loadAdminStudents() {
  if (state.me?.role !== "admin") return;
  try {
    const students = await api("/api/admin/students");
    const tbody = $("#studentRows");
    tbody.replaceChildren();
    students.forEach((student) => {
      const row = make("tr");
      [["O'quvchi", student.name], ["Telefon", student.phone], ["Sinf", student.grade || "—"], ["Buyurtmalar", student.orderCount], ["Faol", student.activeOrders]]
        .forEach(([label, value]) => row.append(makeTableCell(label, String(value))));
      tbody.append(row);
    });
  } catch (error) { toast(error.message, true); }
}
async function loadQuizEditor() {
  if (state.me?.role !== "admin") return;
  const select = $("#quizBookSelect");
  const previous = select.value;
  select.replaceChildren();
  state.books.forEach((book) => {
    const option = document.createElement("option");
    option.value = book.id;
    option.textContent = `${book.title} — ${book.author || ""}`;
    select.append(option);
  });
  if (state.books.some((book) => book.id === previous)) select.value = previous;
  if (select.value) await loadQuizForBook(select.value);
  else renderQuizQuestionEditor([]);
}
async function loadQuizForBook(bookId) {
  const form = $("#quizAdminForm");
  $(".form-error", form).textContent = "";
  try {
    const quiz = await api(`/api/admin/books/${encodeURIComponent(bookId)}/quiz`);
    form.elements.passMark.value = String(quiz.passMark);
    form.elements.timeLimit.value = String(quiz.timeLimit);
    form.elements.maxAttempts.value = String(quiz.maxAttempts);
    renderQuizQuestionEditor(quiz.questions);
  } catch (error) {
    if (error.message !== "Book not found") toast(error.message, true);
    renderQuizQuestionEditor([]);
  }
}
function renderQuizQuestionEditor(questions) {
  const host = $("#quizQuestionEditor");
  host.replaceChildren();
  for (let index = 0; index < 30; index += 1) {
    const item = questions[index] || { question: "", options: ["", "", "", ""], correct: 0 };
    const card = make("fieldset", null, "quiz-question-card");
    card.append(make("legend", `${index + 1}-savol`));
    const question = document.createElement("textarea");
    question.name = `question-${index}`;
    question.required = true;
    question.maxLength = 500;
    question.placeholder = "Savol matni";
    question.value = item.question || "";
    card.append(question);
    const options = make("div", null, "quiz-options");
    item.options.forEach((text, optionIndex) => {
      const label = make("label", null, "quiz-option");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `correct-${index}`;
      radio.value = String(optionIndex);
      radio.required = true;
      radio.checked = item.correct === optionIndex;
      const input = document.createElement("input");
      input.type = "text";
      input.name = `option-${index}-${optionIndex}`;
      input.required = true;
      input.maxLength = 300;
      input.placeholder = `${String.fromCharCode(65 + optionIndex)} javob`;
      input.value = text || "";
      label.append(radio, input);
      options.append(label);
    });
    card.append(options);
    host.append(card);
  }
}
async function saveQuiz(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorNode = $(".form-error", form);
  errorNode.textContent = "";
  const submit = $("button[type=submit]", form);
  submit.disabled = true;
  try {
    const questions = [];
    for (let index = 0; index < 30; index += 1) {
      const question = form.elements[`question-${index}`].value.trim();
      const options = [0, 1, 2, 3].map((optionIndex) => form.elements[`option-${index}-${optionIndex}`].value.trim());
      const correctInput = form.querySelector(`input[name="correct-${index}"]:checked`);
      if (!question || options.some((option) => !option) || !correctInput) {
        throw new Error(`${index + 1}-savolning barcha maydonlarini to‘ldiring`);
      }
      questions.push({ question, options, correct: Number(correctInput.value) });
    }
    await api(`/api/admin/books/${encodeURIComponent(form.elements.bookId.value)}/quiz`, {
      method: "PUT",
      json: {
        passMark: Number(form.elements.passMark.value),
        timeLimit: Number(form.elements.timeLimit.value),
        maxAttempts: Number(form.elements.maxAttempts.value),
        questions,
      },
    });
    toast("30 ta savolli quiz saqlandi");
  } catch (error) {
    errorNode.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
}
function makeTableCell(label, value) {
  const cell = make("td", value);
  cell.dataset.label = label;
  return cell;
}
function renderAdmin() {
  if (!$("#orderRows")) return;
  const search = ($("#orderSearch")?.value || "").trim().toLocaleLowerCase();
  const orderRows = $("#orderRows");
  orderRows.replaceChildren();
  const filtered = state.orders.filter((order) => `${order.name} ${order.phone} ${order.title}`.toLocaleLowerCase().includes(search));
  $("#adminNoOrders").classList.toggle("hide", filtered.length > 0);
  filtered.slice().sort((a, b) => b.at - a.at).forEach((order) => {
    const tr = make("tr");
    const dueValue = order.status === "reserved" ? (order.pickupExpiresAt || order.at + 3 * 864e5) : (order.returnBy || order.at + order.days * 864e5);
    const due = new Date(dueValue);
    const late = ["reserved", "taken"].includes(order.status) && due.getTime() < Date.now();
    [["O'quvchi", order.name], ["Telefon", order.phone], ["Kitob", order.title], ["Muddat", `${order.days} kun`], ["Buyurtma", formatDate(order.at)], [order.status === "reserved" ? "Olib ketish" : "Qaytarish", formatDate(due)]]
      .forEach(([label, value]) => tr.append(makeTableCell(label, value)));
    const status = makeTableCell("Holat", "");
    const statusLabel = late ? "Muddati o'tgan" : order.status === "reserved" ? "Bron qilingan" : order.status === "taken" ? "Olingan" : order.status === "returned" ? "Qaytarilgan" : order.status === "expired" ? "Muddat tugagan" : "Bekor qilingan";
    status.append(make("span", statusLabel, `status-badge${late ? " overdue" : order.status === "returned" ? " returned" : order.status === "taken" ? " taken" : ""}`));
    tr.append(status);
    const actions = makeTableCell("Amallar", "");
    actions.dataset.actions = "true";
    if (!["returned", "cancelled", "expired"].includes(order.status)) {
      const nextStatus = order.status === "reserved" ? "taken" : "returned";
      const returned = make("button", nextStatus === "taken" ? "Olib ketildi" : t("markReturned"), "table-action return");
      returned.type = "button";
      returned.onclick = async () => {
        try {
          await api(`/api/reservations/${encodeURIComponent(order.id)}/status`, { method: "PATCH", json: { status: nextStatus } });
          await Promise.all([loadAdminOrders(), loadBooks(), loadAdminStats()]);
          toast(nextStatus === "returned" ? t("returned") : t("takeBook"));
        }
        catch (error) { toast(error.message, true); }
      };
      actions.append(returned);
      const cancel = make("button", "Bekor qilish", "table-action delete");
      cancel.type = "button";
      cancel.onclick = async () => {
        if (!window.confirm("Bronni bekor qilasizmi?")) return;
        try {
          await api(`/api/reservations/${encodeURIComponent(order.id)}/status`, { method: "PATCH", json: { status: "cancelled" } });
          await Promise.all([loadAdminOrders(), loadBooks(), loadAdminStats()]);
          toast("Bron bekor qilindi");
        } catch (error) { toast(error.message, true); }
      };
      actions.append(cancel);
    }
    tr.append(actions);
    orderRows.append(tr);
  });
  const catalog = $("#catalogRows");
  catalog.replaceChildren();
  state.books.forEach((book) => {
    const row = make("tr");
    [["Kitob", book.title], ["Muallif", book.author || ""], ["Kategoriya", book.category || ""], ["Nusxalar", `${book.available}/${book.copies}`], ["Media", `${safeMediaUrl(book.coverUrl) ? "▧ Muqova " : ""}${safeMediaUrl(book.audioUrl) ? "♫ Audio" : ""}`]]
      .forEach(([label, value]) => row.append(makeTableCell(label, value)));
    const action = makeTableCell("Amallar", "");
    action.dataset.actions = "true";
    const edit = make("button", "Tahrirlash", "table-action");
    edit.type = "button";
    edit.onclick = () => openEditBook(book);
    action.append(edit);
    const remove = make("button", t("deleteBook"), "table-action delete");
    remove.type = "button";
    remove.onclick = async () => {
      if (!window.confirm(t("deleteConfirm"))) return;
      try { await api(`/api/books/${encodeURIComponent(book.id)}`, { method: "DELETE" }); await loadBooks(); }
      catch (error) { toast(error.message, true); }
    };
    action.append(remove); row.append(action); catalog.append(row);
  });
}
function openEditBook(book) {
  state.currentEditId = book.id;
  const form = $("#editBookForm");
  form.elements.title.value = book.title;
  form.elements.author.value = book.author || "";
  form.elements.category.value = book.category || "";
  form.elements.copies.value = String(book.copies ?? 1);
  form.elements.description.value = book.description || "";
  form.elements.marathon.checked = Boolean(book.marathon);
  form.elements.readingDays.value = String(book.readingDays ?? 30);
  form.elements.cover.value = "";
  form.elements.audio.value = "";
  if (form.elements.pdf) form.elements.pdf.value = "";
  $(".form-error", form).textContent = "";
  showModal("#editBookModal");
}
function exportCsv() {
  const rows = [["Student", "Phone", "Book", "Days", "Ordered", "Return by", "Status"], ...state.orders.map((order) => [order.name, order.phone, order.title, order.days, formatDate(order.at), formatDate(order.returnBy || order.at + order.days * 864e5), order.status])];
  const csv = rows.map((row) => row.map((field) => {
    const value = String(field ?? "");
    const safeValue = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
    return `"${safeValue.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  link.download = "school-library-orders.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}
async function openQuiz(bookId) {
  if (state.me?.role !== "student") {
    state.pendingBookId = bookId;
    closeSheet();
    showView("profile");
    setAuthTab("login");
    toast(t("loginRequired"));
    return;
  }
  try {
    const quiz = await api(`/api/books/${encodeURIComponent(bookId)}/quiz`);
    state.quizBookId = bookId;
    $("#quizMeta").textContent = `${quiz.totalQuestions || 30} savol · o‘tish: ${quiz.passMark}% · urinish: ${quiz.attempt}/${quiz.maxAttempts}`;
    const host = $("#studentQuizQuestions");
    host.replaceChildren();
    quiz.questions.forEach((item, index) => {
      const card = make("fieldset", null, "student-quiz-question");
      card.append(make("legend", `${index + 1}. ${item.question}`));
      item.options.forEach((option) => {
        const label = make("label", null, "student-quiz-option");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = item.id;
        radio.value = String(option.id);
        radio.required = true;
        label.append(radio, document.createTextNode(option.text));
        card.append(label);
      });
      host.append(card);
    });
    closeSheet();
    showModal("#quizModal");
  } catch (error) { toast(error.message, true); }
}
async function submitQuiz(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorNode = $(".form-error", form);
  errorNode.textContent = "";
  const answers = [...form.querySelectorAll("fieldset")].map((fieldset) => ({
    id: fieldset.querySelector("input[type=radio]").name,
    option: Number(fieldset.querySelector("input[type=radio]:checked")?.value),
  }));
  if (answers.some((answer) => !Number.isInteger(answer.option))) {
    errorNode.textContent = "Barcha 30 savolga javob bering.";
    return;
  }
  const button = $("button[type=submit]", form);
  button.disabled = true;
  try {
    const result = await api(`/api/books/${encodeURIComponent(state.quizBookId)}/quiz/submit`, { method: "POST", json: { answers } });
    const title = result.passed ? "Ajoyib — quiz muvaffaqiyatli!" : "Natija";
    const message = `${title} ${result.score}% (${result.correctCount}/${result.totalQuestions})`;
    if (result.passed) confettiToast(message);
    else toast(message, true);
  } catch (error) {
    errorNode.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}
function confettiToast(message) {
  toast(message);
  for (let index = 0; index < 18; index += 1) {
    const piece = document.createElement("i");
    piece.className = "quiz-confetti";
    piece.style.setProperty("--confetti-x", `${Math.random() * 100}vw`);
    piece.style.setProperty("--confetti-delay", `${Math.random() * .25}s`);
    piece.style.setProperty("--confetti-color", ["#f2cf66", "#70aa81", "#b9d9c7", "#fff"][index % 4]);
    document.body.append(piece);
    window.setTimeout(() => piece.remove(), 1800);
  }
}
async function loadPublicMarathon() {
  const host = $("#marathonContent");
  try {
    const marathon = await api("/api/marathon");
    if (!marathon) {
      host.innerHTML = '<div class="empty-state"><span class="empty-illustration">🏁</span><h3>Marathon tayyorlanmoqda</h3><p>Kutubxonachi saralashni boshlashini kuting.</p></div>';
      return;
    }
    let progress = null;
    if (state.me?.role === "student") {
      try { progress = await api("/api/marathon/progress"); } catch {}
    }
    const countdown = marathon.endAt ? formatCountdown(marathon.endAt) : "";
    const statusLabel = marathon.status === "running" ? "Davom etmoqda" : marathon.status === "stopped" ? "To‘xtatilgan" : "Coming soon";
    host.replaceChildren();
    const hero = make("div", null, "marathon-hero");
    hero.append(make("p", statusLabel, "eyebrow"), make("h2", marathon.title), make("p", marathon.description || "5 kitoblik o‘qish saralashi"));
    if (marathon.status === "running") {
      const timer = make("div", countdown, "marathon-countdown");
      timer.id = "marathonCountdown";
      hero.append(timer);
    }
    const prize = make("p", `🏆 ${marathon.prizeText || "School gift + special badge"}`, "marathon-prize");
    hero.append(prize);
    host.append(hero);
    const books = make("div", null, "marathon-books");
    marathon.books.forEach((book, index) => {
      const card = make("article", null, "marathon-book-step");
      card.append(make("span", String(index + 1).padStart(2, "0"), "marathon-step-number"));
      card.append(make("h3", book.title), make("p", book.author || ""));
      if (progress?.participant) card.classList.toggle("completed", index < progress.completed);
      books.append(card);
    });
    host.append(books);
    if (marathon.status === "running") {
      const percent = progress ? Math.round((progress.completed / progress.total) * 100) : 0;
      const progressCard = make("div", null, "marathon-progress-card");
      progressCard.append(make("div", `${progress?.completed || 0}/${progress?.total || 5}`, "marathon-progress-count"));
      const bar = make("div", null, "marathon-progress-bar");
      bar.append(make("span"));
      bar.firstElementChild.style.width = `${percent}%`;
      progressCard.append(bar);
      if (state.me?.role === "student") {
        const join = make("button", progress?.participant ? "Marathonda ishtirokchimisiz" : "Marathonga qo‘shilish", "button button-dark button-wide");
        join.disabled = Boolean(progress?.participant);
        join.onclick = async () => {
          try {
            await api("/api/marathon/join", { method: "POST" });
            await loadPublicMarathon();
          } catch (error) { toast(error.message, true); }
        };
        progressCard.append(join);
      } else {
        progressCard.append(make("p", "Marathonga qo‘shilish uchun hisobingizga kiring."));
      }
      host.append(progressCard);
      clearInterval(state.marathonTimer);
      state.marathonTimer = setInterval(() => {
        const timer = $("#marathonCountdown");
        if (timer) timer.textContent = formatCountdown(marathon.endAt);
      }, 1000);
    }
  } catch (error) {
    host.innerHTML = `<div class="empty-state"><p>${error.message}</p></div>`;
  }
}
function formatCountdown(endAt) {
  const remaining = Math.max(0, Number(endAt) - Date.now());
  const days = Math.floor(remaining / 864e5);
  const hours = Math.floor((remaining % 864e5) / 36e5);
  const minutes = Math.floor((remaining % 36e5) / 60000);
  return `${days} kun · ${hours} soat · ${minutes} daqiqa`;
}
async function loadMarathonAdmin() {
  if (state.me?.role !== "admin") return;
  const form = $("#marathonAdminForm");
  const picker = $("#marathonBookPicker");
  const marathon = await api("/api/marathon").catch(() => null);
  if (marathon) {
    form.elements.title.value = marathon.title;
    form.elements.description.value = marathon.description || "";
    form.elements.prizeText.value = marathon.prizeText || "";
    form.elements.durationDays.value = String(marathon.durationDays || 10);
  }
  picker.replaceChildren();
  const marathonBooks = state.books.filter((book) => book.marathon);
  for (let index = 0; index < 5; index += 1) {
    const label = make("label", null, "field");
    label.append(make("span", `${index + 1}-kitob`));
    const select = document.createElement("select");
    select.name = `marathonBook${index}`;
    select.required = true;
    marathonBooks.forEach((book) => {
      const option = document.createElement("option");
      option.value = book.id;
      option.textContent = book.title;
      if (marathon?.books[index]?.id === book.id) option.selected = true;
      select.append(option);
    });
    label.append(select);
    picker.append(label);
  }
}
async function saveMarathonAdmin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorNode = $(".form-error", form);
  errorNode.textContent = "";
  try {
    const bookIds = [0, 1, 2, 3, 4].map((index) => form.elements[`marathonBook${index}`].value);
    await api("/api/admin/marathon", {
      method: "PUT",
      json: {
        title: form.elements.title.value,
        description: form.elements.description.value,
        prizeText: form.elements.prizeText.value,
        durationDays: Number(form.elements.durationDays.value),
        bookIds,
      },
    });
    toast("Marathon saqlandi");
  } catch (error) { errorNode.textContent = error.message; }
}
async function loadRanking(type = "marathon", period = "all") {
  $$(".ranking-tab").forEach((button) => button.classList.toggle("active", button.dataset.ranking === type));
  $("#rankingFilters").classList.toggle("hide", type !== "overall");
  try {
    const endpoint = type === "marathon"
      ? "/api/ranking/marathon"
      : `/api/ranking/overall?period=${encodeURIComponent(period)}`;
    const rows = await api(endpoint);
    const podium = $("#rankingPodium");
    const list = $("#rankingList");
    podium.replaceChildren();
    list.replaceChildren();
    if (!rows.length) {
      podium.innerHTML = '<div class="empty-state compact"><p>Hozircha reyting natijalari yo‘q.</p></div>';
      return;
    }
    const podiumOrder = [rows[1], rows[0], rows[2]].filter(Boolean);
    podiumOrder.forEach((row) => {
      const rank = rows.indexOf(row) + 1;
      const item = make("div", null, `podium-place place-${rank}`);
      item.append(make("span", rank === 1 ? "🥇" : rank === 2 ? "🥈" : "🥉", "podium-medal"));
      item.append(make("strong", row.name), make("small", `${row.finishedCount || 0} kitob`));
      if (row.id === state.me?.id) item.classList.add("is-me");
      podium.append(item);
    });
    rows.forEach((row, index) => {
      const item = make("div", null, "ranking-row");
      if (row.id === state.me?.id) item.classList.add("is-me");
      item.append(
        make("span", String(index + 1).padStart(2, "0"), "ranking-position"),
        make("strong", row.name),
        make("span", row.grade || "—", "ranking-grade"),
        make("b", `${row.finishedCount || 0}`, "ranking-count"),
      );
      list.append(item);
    });
  } catch (error) { toast(error.message, true); }
}
async function handleStudentLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorNode = $(".form-error", form);
  errorNode.textContent = "";
  const values = Object.fromEntries(new FormData(form));
  const phone = normalizePhone(String(values.phone || ""));
  if (!phone) { errorNode.textContent = t("invalidPhone"); return; }
  try {
    const result = await api("/api/auth/login", { json: { phone, password: values.password, stay: values.stay === "on" } });
    form.reset();
    await setUser(result.user, t("loginSuccess"));
  } catch (error) { errorNode.textContent = error.message; }
}
async function handleStudentRegister(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorNode = $(".form-error", form);
  errorNode.textContent = "";
  const values = Object.fromEntries(new FormData(form));
  const phone = normalizePhone(String(values.phone || ""));
  if (!phone) { errorNode.textContent = t("invalidPhone"); return; }
  if (String(values.password || "").length < 6) { errorNode.textContent = t("passwordMin"); return; }
  if (values.password !== values.confirmPassword) { errorNode.textContent = t("passwordMismatch"); return; }
  try {
    const result = await api("/api/auth/register", { json: { name: values.name, phone, grade: values.grade, password: values.password, stay: true } });
    form.reset();
    await setUser(result.user, t("registerSuccess"));
  } catch (error) { errorNode.textContent = error.message; }
}
async function handleAdminLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const errorNode = $(".form-error", form);
  errorNode.textContent = "";
  const values = Object.fromEntries(new FormData(form));
  try {
    const result = await api("/api/admin/login", { json: { username: values.username, password: values.password } });
    form.reset();
    closeModal($("#adminLoginModal"));
    await setUser(result.user);
    toast(t("greeting"));
  } catch (error) { errorNode.textContent = error.message || t("adminLoginError"); }
}
async function logout() {
  try { await api("/api/auth/logout", { method: "POST" }); }
  catch (error) { toast(error.message, true); }
  await setUser(null, t("loggedOut"));
}
async function addBook(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const fields = new FormData(form);
  const cover = $("input[name=cover]", form).files[0];
  const audio = $("input[name=audio]", form).files[0];
  const pdf = $("input[name=pdf]", form)?.files[0];
  if (cover?.size > 10 * 1024 * 1024) { toast("Muqova hajmi 10 MB dan kichik bo‘lishi kerak.", true); return; }
  if (audio?.size > 20 * 1024 * 1024) { toast("Audio fayl hajmi 20 MB dan kichik bo‘lishi kerak.", true); return; }
  if (pdf?.size > 100 * 1024 * 1024) { toast("PDF fayl hajmi 100 MB dan oshmasligi kerak.", true); return; }
  const button = $("button[type=submit]", form);
  button.disabled = true;
  const uploaded = [];
  setBookUploadStatus(form, pdf ? t("pdfUploading") : "");
  try {
    const mediaStorage = await ensureMediaStorage();
    let created;
    if (mediaStorage === "vercel-blob") {
      const coverBlob = cover ? await uploadMedia(cover, "cover") : null;
      if (coverBlob) uploaded.push(coverBlob.url);
      const audioBlob = audio ? await uploadMedia(audio, "audio") : null;
      if (audioBlob) uploaded.push(audioBlob.url);
      const pdfBlob = pdf ? await uploadMedia(pdf, "pdf") : null;
      if (pdfBlob) uploaded.push(pdfBlob.url);
      const book = bookMetadata(fields);
      if (pdf) setBookUploadStatus(form, t("pdfProcessing"));
      created = await api("/api/books", {
        method: "POST",
        json: { ...book, coverUrl: coverBlob?.url || null, audioUrl: audioBlob?.url || null, ...(pdfBlob ? { pdfUrl: pdfBlob.url } : {}) },
      });
    } else if (mediaStorage === "unavailable") {
      if (cover || audio || pdf) throw new Error("Vercel Blob ulanmagan. Kitobni media fayllarisiz qo‘shing yoki avval Blob’ni ulang.");
      created = await api("/api/books", { method: "POST", json: bookMetadata(fields) });
    } else if (mediaStorage === "unknown") {
      if (cover || audio || pdf) throw new Error("Media sozlamasini aniqlab bo‘lmadi. Media fayllarisiz qayta urinib ko‘ring yoki sahifani yangilang.");
      created = await api("/api/books", { method: "POST", json: bookMetadata(fields) });
    } else {
      fields.delete("cover");
      fields.delete("audio");
      fields.delete("pdf");
      if (cover) fields.append("cover", cover);
      if (audio) fields.append("audio", audio);
      if (pdf) fields.append("pdf", pdf);
      if (pdf) setBookUploadStatus(form, t("pdfProcessing"));
      created = await api("/api/books", { method: "POST", body: fields });
    }
    form.reset();
    setBookUploadStatus(form, "");
    toast(pdf ? created.textAvailable ? t("bookAddedText") : t("bookAddedScanned") : t("bookAdded"));
    await loadBooks();
  } catch (error) {
    if (state.mediaStorage === "vercel-blob") await discardUploadedMedia(uploaded);
    setBookUploadStatus(form, error.message);
    toast(error.message, true);
  }
  finally { button.disabled = false; }
}
async function editBook(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const fields = new FormData(form);
  const cover = form.elements.cover.files[0];
  const audio = form.elements.audio.files[0];
  const pdf = form.elements.pdf?.files[0];
  if (cover?.size > 10 * 1024 * 1024) { $(".form-error", form).textContent = "Muqova hajmi 10 MB dan kichik bo‘lishi kerak."; return; }
  if (audio?.size > 20 * 1024 * 1024) { $(".form-error", form).textContent = "Audio fayl hajmi 20 MB dan kichik bo‘lishi kerak."; return; }
  if (pdf?.size > 100 * 1024 * 1024) { $(".form-error", form).textContent = "PDF fayl hajmi 100 MB dan oshmasligi kerak."; return; }
  const submit = $("button[type=submit]", form);
  submit.disabled = true;
  $(".form-error", form).textContent = "";
  const uploaded = [];
  setBookUploadStatus(form, pdf ? t("pdfUploading") : "");
  try {
    const mediaStorage = await ensureMediaStorage();
    let updated;
    if (mediaStorage === "vercel-blob") {
      const coverBlob = cover ? await uploadMedia(cover, "cover") : null;
      if (coverBlob) uploaded.push(coverBlob.url);
      const audioBlob = audio ? await uploadMedia(audio, "audio") : null;
      if (audioBlob) uploaded.push(audioBlob.url);
      const pdfBlob = pdf ? await uploadMedia(pdf, "pdf") : null;
      if (pdfBlob) uploaded.push(pdfBlob.url);
      const book = bookMetadata(fields);
      if (pdf) setBookUploadStatus(form, t("pdfProcessing"));
      updated = await api(`/api/books/${encodeURIComponent(state.currentEditId)}`, {
        method: "PUT",
        json: { ...book, ...(coverBlob ? { coverUrl: coverBlob.url } : {}), ...(audioBlob ? { audioUrl: audioBlob.url } : {}), ...(pdfBlob ? { pdfUrl: pdfBlob.url } : {}) },
      });
    } else if (mediaStorage === "unavailable") {
      if (cover || audio || pdf) throw new Error("Vercel Blob ulanmagan. Media fayllarni tahrirlash uchun avval Blob’ni ulang.");
      updated = await api(`/api/books/${encodeURIComponent(state.currentEditId)}`, { method: "PUT", json: bookMetadata(fields) });
    } else if (mediaStorage === "unknown") {
      if (cover || audio || pdf) throw new Error("Media sozlamasini aniqlab bo‘lmadi. Media fayllarisiz qayta urinib ko‘ring yoki sahifani yangilang.");
      updated = await api(`/api/books/${encodeURIComponent(state.currentEditId)}`, { method: "PUT", json: bookMetadata(fields) });
    } else {
      for (const name of ["cover", "audio", "pdf"]) if (!form.elements[name]?.files.length) fields.delete(name);
      if (pdf) setBookUploadStatus(form, t("pdfProcessing"));
      updated = await api(`/api/books/${encodeURIComponent(state.currentEditId)}`, { method: "PUT", body: fields });
    }
    closeModal($("#editBookModal"));
    toast(pdf ? updated.textAvailable ? t("bookAddedText") : t("bookAddedScanned") : "Kitob ma'lumotlari saqlandi");
    await loadBooks();
  } catch (error) {
    if (state.mediaStorage === "vercel-blob") await discardUploadedMedia(uploaded);
    $(".form-error", form).textContent = error.message;
    setBookUploadStatus(form, error.message);
  }
  finally { submit.disabled = false; }
}
function installBindings() {
  $$("[data-view]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
  $$("[data-auth-tab]").forEach((button) => button.addEventListener("click", () => setAuthTab(button.dataset.authTab)));
  $$("[data-admin-tab]").forEach((button) => button.addEventListener("click", () => setAdminTab(button.dataset.adminTab)));
  $$("[data-close-modal]").forEach((button) => button.addEventListener("click", () => closeModal(button.closest(".modal-backdrop"))));
  $$("[data-close-sheet]").forEach((button) => button.addEventListener("click", closeSheet));
  $$(".modal-backdrop").forEach((modal) => modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(modal); }));
  $("#bookSheet").addEventListener("click", (event) => { if (event.target === $("#bookSheet")) closeSheet(); });
  $("#adminOpen").addEventListener("click", () => showModal("#adminLoginModal"));
  $("#adminOpenProfile").addEventListener("click", () => showModal("#adminLoginModal"));
  $("#adminAddBookShortcut").addEventListener("click", () => {
    setAdminTab("catalog");
    const form = $("#addBookForm");
    form.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    form.elements.title.focus({ preventScroll: true });
  });
  $("#logoutButton").addEventListener("click", logout);
  let searchTimer;
  $("#searchInput").addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => loadBooks(true), 160);
  });
  $("#audioFilter").addEventListener("click", () => { state.audioOnly = !state.audioOnly; loadBooks(true); });
  $("#studentLoginForm").addEventListener("submit", handleStudentLogin);
  $("#studentRegisterForm").addEventListener("submit", handleStudentRegister);
  $("#adminLoginForm").addEventListener("submit", handleAdminLogin);
  $("#addBookForm").addEventListener("submit", addBook);
  $("#editBookForm").addEventListener("submit", editBook);
  $("#quizAdminForm").addEventListener("submit", saveQuiz);
  $("#quizBookSelect").addEventListener("change", (event) => loadQuizForBook(event.target.value));
  $("#studentQuizForm").addEventListener("submit", submitQuiz);
  $("#marathonAdminForm").addEventListener("submit", saveMarathonAdmin);
  $("#startMarathon").addEventListener("click", async () => {
    if (!window.confirm("Marathonni boshlaysizmi?")) return;
    try { await api("/api/admin/marathon/start", { method: "POST" }); toast("Marathon boshlandi"); await loadMarathonAdmin(); }
    catch (error) { toast(error.message, true); }
  });
  $("#stopMarathon").addEventListener("click", async () => {
    if (!window.confirm("Marathonni to‘xtatasizmi?")) return;
    try { await api("/api/admin/marathon/stop", { method: "POST" }); toast("Marathon to‘xtatildi"); }
    catch (error) { toast(error.message, true); }
  });
  $("#resetMarathon").addEventListener("click", async () => {
    if (!window.confirm("Marathonni reset qilasizmi? Barcha ishtirokchilar o‘chiriladi.")) return;
    try { await api("/api/admin/marathon/reset", { method: "POST" }); toast("Marathon reset qilindi"); await loadMarathonAdmin(); }
    catch (error) { toast(error.message, true); }
  });
  $$("[data-ranking]").forEach((button) => button.addEventListener("click", () => loadRanking(button.dataset.ranking)));
  $$("[data-period]").forEach((button) => button.addEventListener("click", () => {
    $$("[data-period]").forEach((item) => item.classList.toggle("active", item === button));
    loadRanking("overall", button.dataset.period);
  }));
  $("#orderSearch").addEventListener("input", renderAdmin);
  $("#exportOrders").addEventListener("click", exportCsv);
  $("#loadMoreBooks").addEventListener("click", () => loadBooks(false));
  $$("[data-download]").forEach((button) => button.addEventListener("click", downloadApp));
  $$(".password-toggle").forEach((button) => button.addEventListener("click", () => {
    const input = button.parentElement.querySelector("input");
    input.type = input.type === "password" ? "text" : "password";
  }));
  const passwordInput = $("#studentRegisterForm [name=password]");
  passwordInput.addEventListener("input", () => {
    const value = passwordInput.value;
    const strength = value.length < 6 ? 0 : (/[A-Za-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value) ? 3 : (/[A-Za-z]/.test(value) && /\d/.test(value) || value.length >= 10 ? 2 : 1));
    $(".strength-meter").dataset.strength = String(strength);
  });
  $("#languageSelect").addEventListener("change", (event) => {
    state.language = event.target.value;
    localStorage.setItem("library-language", state.language);
    translateStatic();
    if (state.me?.role === "student") renderSignedProfile();
    if (state.me?.role === "student" && state.activeView === "orders") renderMyOrders();
    if (state.me?.role === "admin") renderAdmin();
    loadDownloadInfo();
  });
  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("library-theme", next);
  });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); $("#searchInput").focus(); }
    if (event.key === "Escape") { closeSheet(); $$(".modal-backdrop.open").forEach(closeModal); }
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPrompt = event;
  });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("/sw.js").catch((error) => console.error("Service worker registration failed:", error));
  }
  if (window.Capacitor?.isNativePlatform?.()) {
    const nativeApp = window.Capacitor.registerPlugin("App");
    nativeApp.addListener("backButton", () => {
      if ($("#bookSheet").classList.contains("open")) { closeSheet(); return; }
      const modal = $(".modal-backdrop.open");
      if (modal) { closeModal(modal); return; }
      if (state.activeView !== "books") { showView("books"); return; }
      nativeApp.exitApp();
    }).catch((error) => console.error("Android back-button setup failed:", error));
    const statusBar = window.Capacitor.registerPlugin("StatusBar");
    statusBar.setBackgroundColor({ color: "#183c36" }).catch((error) => console.error("Status bar setup failed:", error));
  }
}
function initTheme() {
  const stored = localStorage.getItem("library-theme");
  const theme = stored || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
}
async function init() {
  initTheme();
  translateStatic();
  updateMediaInputAvailability();
  installBindings();
  await Promise.all([loadBooks(), loadDownloadInfo()]);
  try {
    const result = await api("/api/auth/me");
    if (result.user) await setUser(result.user);
    else document.body.classList.add("auth-locked");
  } catch (error) {
    if (!/unauthorized/i.test(error.message)) toast(error.message, true);
  }
}
init();
