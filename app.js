// ============================================
// СПРАВОЧНИКИ (данные, которые вы уже знаете как эколог)
// ============================================

// Список всех СЭС компании (из вашего файла Excel)
const SES_LIST = [
    "Светлинская СЭС", "Оренбургская СЭС 1", "Новосергиевская СЭС",
    "Сакмарская СЭС", "Державинская СЭС", "Оренбургская СЭС 5",
    "Сорочинская СЭС", "Чкаловская СЭС", "Елшанская СЭС",
    "Григорьевская СЭС", "Новопереволоцкая СЭС", "Переволоцкая СЭС",
    "Плешановская СЭС", "Грачевская СЭС", "Соль-Илецкая СЭС",
    "Домбаровская СЭС", "Кош-Агачская СЭС", "Усть-Канская СЭС",
    "Онгудайская СЭС", "Майминская СЭС", "Ининская СЭС",
    "Чемальская СЭС", "Усть-Коксинская СЭС", "Нововаршавская СЭС",
    "Русско-Полянская СЭС", "СЭС Авангард", "Бичурская СЭС",
    "Хоринская СЭС", "Торейская СЭС", "Джидинская СЭС",
    "Новобичурская СЭС", "Борзинская СЭС", "Читинская СЭС",
    "Черновская СЭС", "Абагатуйская СЭС", "Адыгейская СЭС",
    "Шовгеновская СЭС", "Лабинская СЭС", "Северская СЭС",
    "Ахтубинская СЭС", "Лиманская СЭС", "Богдинская СЭС",
    "СЭС Нива", "Фунтовская СЭС", "Болхунская СЭС",
    "Лаганская СЭС", "Малодербетовская СЭС", "Яшкульская СЭС",
    "Красинская СЭС", "Южно-Сухокумская СЭС", "Ногайская СЭС",
    "СЭС Зодиак", "Наурская СЭС", "СЭС Ачхой-Мартановская",
    "Курчалоевская СЭС", "Пугачевская СЭС", "Орловгайская СЭС",
    "Новоузенская СЭС", "Дергачевская СЭС", "Александро-Гайская СЭС",
    "Бурибаевская СЭС", "Исянгуловская СЭС", "Бугульчанская СЭС",
    "Бурзянская СЭС", "Свердловская СЭС", "Дежневская СЭС",
    "Семеновская СЭС", "Октябрьская СЭС", "Смирновская СЭС"
];

// Типовые отходы СЭС и ремонта электрооборудования (по ФККО)
const WASTE_TYPES = [
    { name: "Трансформаторное масло отработанное", code: "4 06 011 02 42 2", danger: "III" },
    { name: "Лампы ртутные отработанные", code: "4 71 101 01 52 1", danger: "I" },
    { name: "Бой ламп ртутных", code: "4 71 101 02 52 1", danger: "I" },
    { name: "Аккумуляторы свинцовые отработанные", code: "4 92 111 01 71 2", danger: "II" },
    { name: "Солнечные панели отработанные (битые)", code: "4 91 100 01 29 4", danger: "IV" },
    { name: "Кабели силовые отработанные (медные)", code: "4 27 111 11 20 2", danger: "III" },
    { name: "Оборудование электронное отработанное", code: "4 91 100 01 49 4", danger: "IV" },
    { name: "Мусор производственный", code: "4 91 900 01 72 5", danger: "V" },
    { name: "Масло моторное отработанное", code: "4 06 012 02 42 2", danger: "III" },
    { name: "Ветошь промасленная", code: "4 28 111 00 20 4", danger: "IV" }
];

// ============================================
// РАБОТА С БАЗОЙ ДАННЫХ (IndexedDB)
// ============================================

let db;
const DB_NAME = "WasteAppDB";
const STORE_NAME = "wasteRecords";

// Инициализация базы данных при запуске
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);

        request.onerror = () => reject("Ошибка открытия БД");

        request.onsuccess = (event) => {
            db = event.target.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const database = event.target.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
            }
        };
    });
}

// Сохранение записи
function saveRecord(record) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.add(record);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Ошибка сохранения");
    });
}

// Получение всех записей
function getAllRecords() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject("Ошибка чтения");
    });
}

// Удаление записи
function deleteRecord(id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject("Ошибка удаления");
    });
}

// ============================================
// ЗАПОЛНЕНИЕ ВЫПАДАЮЩИХ СПИСКОВ
// ============================================

function fillSelect(selectId, items, valueField = null) {
    const select = document.getElementById(selectId);
    items.forEach(item => {
        const option = document.createElement("option");
        if (valueField) {
            option.value = item[valueField];
            option.textContent = `${item.name} (ФККО: ${item.code}, ${item.danger} кл.)`;
        } else {
            option.value = item;
            option.textContent = item;
        }
        select.appendChild(option);
    });
}

// ============================================
// ОТОБРАЖЕНИЕ СПИСКА ОПЕРАЦИЙ
// ============================================

async function renderList() {
    const list = document.getElementById("waste-list");
    const countEl = document.getElementById("count");
    const records = await getAllRecords();

    countEl.textContent = records.length;

    if (records.length === 0) {
        list.innerHTML = '<div id="empty-message">Пока нет записей. Зафиксируйте первую операцию выше.</div>';
        return;
    }

    // Сортируем: новые сверху
    records.sort((a, b) => b.id - a.id);

    list.innerHTML = records.map(r => `
        <div class="waste-item">
            <div class="title">${r.sesName}</div>
            <div class="details">
                <strong>${r.wasteType}</strong><br>
                📦 ${r.amount} т | 📅 ${r.date} | 📍 ${r.place || "—"}<br>
                ${r.comment ? `💬 ${r.comment}` : ""}
            </div>
            <button class="delete-btn" onclick="handleDelete(${r.id})">🗑 Удалить</button>
        </div>
    `).join("");
}

// ============================================
// ОБРАБОТЧИКИ СОБЫТИЙ
// ============================================

async function handleSubmit(event) {
    event.preventDefault(); // Отменяем стандартную отправку формы

    const record = {
        sesName: document.getElementById("ses-name").value,
        wasteType: document.getElementById("waste-type").value,
        amount: parseFloat(document.getElementById("waste-amount").value),
        date: document.getElementById("waste-date").value,
        place: document.getElementById("waste-place").value,
        comment: document.getElementById("waste-comment").value,
        createdAt: new Date().toISOString()
    };

    try {
        await saveRecord(record);
        alert("✅ Операция сохранена!");
        document.getElementById("waste-form").reset();
        document.getElementById("waste-date").valueAsDate = new Date();
        await renderList();
    } catch (e) {
        alert("❌ Ошибка: " + e);
    }
}

async function handleDelete(id) {
    if (!confirm("Удалить эту запись?")) return;
    try {
        await deleteRecord(id);
        await renderList();
    } catch (e) {
        alert("❌ Ошибка: " + e);
    }
}

// Делаем handleDelete доступной глобально (для onclick в HTML)
window.handleDelete = handleDelete;

// ============================================
// ОТСЛЕЖИВАНИЕ ОНЛАЙН/ОФФЛАЙН СТАТУСА
// ============================================

function updateOnlineStatus() {
    const status = document.getElementById("status");
    if (navigator.onLine) {
        status.textContent = "● Онлайн";
        status.style.background = "rgba(255,255,255,0.2)";
    } else {
        status.textContent = "○ Оффлайн (данные сохранены локально)";
        status.style.background = "#c62828";
    }
}

// ============================================
// ЗАПУСК ПРИЛОЖЕНИЯ
// ============================================

async function startApp() {
    try {
        await initDB();
        fillSelect("ses-name", SES_LIST);
        fillSelect("waste-type", WASTE_TYPES, "name");

        // Устанавливаем сегодняшнюю дату по умолчанию
        document.getElementById("waste-date").valueAsDate = new Date();

        document.getElementById("waste-form").addEventListener("submit", handleSubmit);

        await renderList();
        updateOnlineStatus();

        window.addEventListener("online", updateOnlineStatus);
        window.addEventListener("offline", updateOnlineStatus);

        console.log("✅ Приложение запущено");
    } catch (e) {
        alert("Ошибка запуска: " + e);
    }
}

startApp();

// ============================================
// РЕГИСТРАЦИЯ SERVICE WORKER (для оффлайн-режима)
// ============================================

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js")
        .then(() => console.log("✅ Service Worker зарегистрирован"))
        .catch(err => console.error("❌ Ошибка SW:", err));
}