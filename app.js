// ============================================
// СПРАВОЧНИКИ
// ============================================

const SES_LIST = [
    "Светлинская СЭС (ПК 1, ПК 2)", "Оренбургская СЭС 1", "Новосергиевская СЭС (Оренбургская СЭС 4)",
    "Сакмарская СЭС (Орская СЭС)", "Державинская СЭС", "Оренбургская СЭС 5",
    "Сорочинская СЭС (Оренбургская СЭС 3)", "Чкаловская СЭС", "Елшанская СЭС",
    "Григорьевская СЭС", "Новопереволоцкая СЭС", "Переволоцкая СЭС",
    "Плешановская СЭС", "Грачевская СЭС", "Соль-Илецкая СЭС",
    "Домбаровская СЭС", "Кош-Агачская СЭС", "Усть-Канская СЭС",
    "Онгудайская СЭС", "Майминская СЭС", "Ининская СЭС",
    "Чемальская СЭС", "Усть-Коксинская СЭС", "Нововаршавская СЭС",
    "Русско-Полянская СЭС", "СЭС Авангард", "Бичурская СЭС",
    "Хоринская СЭС", "Торейская СЭС", "Джидинская СЭС",
    "Новобичурская СЭС", "Борзинская СЭС", "Читинская СЭС",
    "Черновская СЭС", "Абагатуйская СЭС", "Адыгейская СЭС",
    "Шовгеновская СЭС", "Лабинская СЭС", "Северская СЭС (4,9х9)",
    "Ахтубинская СЭС", "Лиманская СЭС", "Богдинская СЭС",
    "СЭС Нива", "Фунтовская СЭС", "Болхунская СЭС",
    "Лаганская СЭС", "Малодербетовская СЭС", "Яшкульская СЭС",
    "Красинская СЭС", "Южно-Сухокумская СЭС", "Ногайская СЭС (Чолпан)",
    "СЭС Зодиак", "Наурская СЭС", "СЭС Ачхой-Мартановская",
    "Курчалоевская СЭС (Предгорная)", "Пугачевская СЭС", "Орловгайская СЭС",
    "Новоузенская СЭС", "Дергачевская СЭС", "Александро-Гайская СЭС",
    "Бурибаевская СЭС", "Исянгуловская СЭС", "Бугульчанская СЭС",
    "Верхняя, Нижняя Бурзянская СЭС", "Свердловская СЭС", "Дежневская СЭС",
    "Семеновская СЭС", "Октябрьская СЭС", "Смирновская СЭС"
];

const WASTE_TYPES = [
    { name: "Трансформаторное масло отработанное", code: "4 06 011 02 42 2", danger: 3 },
    { name: "Лампы ртутные отработанные", code: "4 71 101 01 52 1", danger: 1 },
    { name: "Бой ламп ртутных", code: "4 71 101 02 52 1", danger: 1 },
    { name: "Аккумуляторы свинцовые отработанные", code: "4 92 111 01 71 2", danger: 2 },
    { name: "Солнечные панели отработанные (битые)", code: "4 91 100 01 29 4", danger: 4 },
    { name: "Кабели силовые отработанные (медные)", code: "4 27 111 11 20 2", danger: 3 },
    { name: "Оборудование электронное отработанное", code: "4 91 100 01 49 4", danger: 4 },
    { name: "Мусор производственный", code: "4 91 900 01 72 5", danger: 5 },
    { name: "Масло моторное отработанное", code: "4 06 012 02 42 2", danger: 3 },
    { name: "Ветошь промасленная", code: "4 28 111 00 20 4", danger: 4 }
];

// Роли и их права доступа к вкладкам
const ROLES = {
    'ses-head': { 
        name: 'Начальник СЭС', 
        tabs: ['form', 'list'],
        canEditLimits: false,
        canDelete: false
    },
    'ecologist': { 
        name: 'Эколог', 
        tabs: ['form', 'list', 'limits', 'reports', '2tp', 'admin'],
        canEditLimits: true,
        canDelete: true
    },
    'pb-head': { 
        name: 'Начальник ПБ', 
        tabs: ['form', 'list', 'limits', 'reports', '2tp'],
        canEditLimits: false,
        canDelete: false
    }
};

// Глобальные переменные
let currentUser = null;
let allRecords = [];
let limitsData = {};

// ============================================
// РАБОТА С INDEXEDDB (локальная база данных)
// ============================================

let db;
const DB_NAME = "WasteAppDB_v2";
const STORE_RECORDS = "wasteRecords";
const STORE_LIMITS = "limits";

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
            if (!database.objectStoreNames.contains(STORE_RECORDS)) {
                database.createObjectStore(STORE_RECORDS, { keyPath: "id", autoIncrement: true });
            }
            if (!database.objectStoreNames.contains(STORE_LIMITS)) {
                database.createObjectStore(STORE_LIMITS, { keyPath: "key" });
            }
        };
    });
}

function dbAdd(storeName, data) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction([storeName], "readwrite");
        const store = tx.objectStore(storeName);
        const req = store.add(data);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject("Ошибка сохранения");
    });
}

function dbPut(storeName, data) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction([storeName], "readwrite");
        const store = tx.objectStore(storeName);
        const req = store.put(data);
        req.onsuccess = () => resolve();
        req.onerror = () => reject("Ошибка сохранения");
    });
}

function dbGetAll(storeName) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction([storeName], "readonly");
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject("Ошибка чтения");
    });
}

function dbDelete(storeName, id) {
    return new Promise((resolve, reject) => {
        const tx = db.transaction([storeName], "readwrite");
        const store = tx.objectStore(storeName);
        const req = store.delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject("Ошибка удаления");
    });
}

// ============================================
// АВТОРИЗАЦИЯ (ролевая модель)
// ============================================

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = document.getElementById('login-user').value.trim();
    const role = document.getElementById('login-role').value;
    const ses = document.getElementById('login-ses').value;

    if (!user) {
        alert('Введите логин');
        return;
    }

    currentUser = { user, role, ses };
    // Сохраняем в localStorage для удобства
    localStorage.setItem('currentUser', JSON.stringify(currentUser));

    await loadAllData();
    showApp();
});

document.getElementById('logout-btn').addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('currentUser');
    document.getElementById('app-screen').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
});

function showApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'block';

    const role = ROLES[currentUser.role];
    document.getElementById('user-info').innerHTML = 
        `<strong>${role.name}</strong><br>${currentUser.ses === 'all' ? 'Все объекты' : currentUser.ses}`;

    // Показываем/скрываем вкладки по роли
    document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
        const tabName = btn.dataset.tab;
        if (role.tabs.includes(tabName)) {
            btn.style.display = 'block';
        } else {
            btn.style.display = 'none';
        }
    });

    // Заполняем справочники
    fillSelect('ses-name', SES_LIST, currentUser.ses !== 'all' ? currentUser.ses : null);
    fillSelect('waste-type', WASTE_TYPES, true);
    fillSelect('filter-ses', SES_LIST, null, true);
    fillSelect('limit-ses', SES_LIST);
    fillSelect('tp-ses', SES_LIST, null, true);
    fillSelect('login-ses', SES_LIST, null, true);

    document.getElementById('waste-date').valueAsDate = new Date();

    setupTabs();
    renderLimitsAdmin();
}

// Авто-вход, если уже были в системе
async function autoLogin() {
    const saved = localStorage.getItem('currentUser');
    if (saved) {
        currentUser = JSON.parse(saved);
        await initDB();
        await loadAllData();
        showApp();
    }
}

// ============================================
// ЗАГРУЗКА ДАННЫХ
// ============================================

async function loadAllData() {
    allRecords = await dbGetAll(STORE_RECORDS);
    allRecords.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const limitsArr = await dbGetAll(STORE_LIMITS);
    limitsData = {};
    limitsArr.forEach(l => { limitsData[l.key] = l; });
}

// ============================================
// ВКЛАДКИ
// ============================================

function setupTabs() {
    document.querySelectorAll('.tab-btn[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    switchTab('form');
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`tab-${tabName}`).classList.add('active');
    const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    if (tabName === 'list') renderList();
    if (tabName === 'limits') renderLimitsDashboard();
    if (tabName === 'admin') renderLimitsAdmin();
}

// ============================================
// СОХРАНЕНИЕ ОПЕРАЦИИ С КОНТРОЛЕМ ЛИМИТОВ
// ============================================

document.getElementById('waste-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const sesName = document.getElementById('ses-name').value;
    const wasteTypeIdx = parseInt(document.getElementById('waste-type').value);
    const wasteType = WASTE_TYPES[wasteTypeIdx];
    const amount = parseFloat(document.getElementById('waste-amount').value);
    const date = document.getElementById('waste-date').value;
    const operation = document.getElementById('operation-type').value;

    if (!date) {
        alert('Укажите дату');
        return;
    }

    // КОНТРОЛЬ ЛИМИТОВ для образования отходов
    if (operation === 'formation') {
        const limitKey = `${sesName}_${wasteType.danger}`;
        const limit = limitsData[limitKey];

        if (limit) {
            const year = parseInt(date.split('-')[0]);
            const currentTotal = getCurrentTotal(sesName, wasteType.danger, year);
            const newTotal = currentTotal + amount;
            const percent = (newTotal / limit.value) * 100;

            const warningBox = document.getElementById('limit-warning');

            if (percent >= 100) {
                warningBox.className = 'warning-box danger';
                warningBox.innerHTML = 
                    `🚫 <strong>ОПЕРАЦИЯ ЗАБЛОКИРОВАНА!</strong><br>` +
                    `Превышение лимита НООЛР для ${sesName} (${wasteType.danger} класс).<br>` +
                    `Лимит: ${limit.value.toFixed(4)} т | Факт с учётом операции: ${newTotal.toFixed(4)} т (${percent.toFixed(1)}%).<br>` +
                    `Необходимо получить сверхлимитное разрешение или организовать вывоз.`;
                warningBox.style.display = 'block';
                return; // БЛОКИРУЕМ сохранение
            } else if (percent >= 80) {
                warningBox.className = 'warning-box warning';
                warningBox.innerHTML = 
                    `⚠️ <strong>ВНИМАНИЕ! Критическое использование лимита.</strong><br>` +
                    `Использовано ${percent.toFixed(1)}% лимита НООЛР.<br>` +
                    `Лимит: ${limit.value.toFixed(4)} т | Факт: ${newTotal.toFixed(4)} т.<br>` +
                    `Рекомендуется ускорить передачу отходов подрядчику.`;
                warningBox.style.display = 'block';
            } else {
                warningBox.style.display = 'none';
            }
        }
    }

    const record = {
        sesName,
        wasteTypeName: wasteType.name,
        wasteCode: wasteType.code,
        wasteClass: wasteType.danger,
        amount,
        date,
        operation,
        place: document.getElementById('waste-place').value,
        doc: document.getElementById('waste-doc').value,
        comment: document.getElementById('waste-comment').value,
        createdBy: currentUser.user,
        createdAt: new Date().toISOString(),
        year: parseInt(date.split('-')[0])
    };

    try {
        await dbAdd(STORE_RECORDS, record);
        alert('✅ Операция сохранена!');
        document.getElementById('waste-form').reset();
        document.getElementById('waste-date').valueAsDate = new Date();
        fillSelect('ses-name', SES_LIST, currentUser.ses !== 'all' ? currentUser.ses : null);
        fillSelect('waste-type', WASTE_TYPES, true);
        document.getElementById('limit-warning').style.display = 'none';
        await loadAllData();
    } catch (err) {
        alert('❌ Ошибка: ' + err);
    }
});

// Подсчёт суммы по СЭС + классу за год
function getCurrentTotal(sesName, wasteClass, year) {
    return allRecords
        .filter(r => r.sesName === sesName && 
                     r.wasteClass === wasteClass && 
                     r.operation === 'formation' &&
                     r.year === year)
        .reduce((sum, r) => sum + (r.amount || 0), 0);
}

// ============================================
// ЖУРНАЛ ОПЕРАЦИЙ
// ============================================

function renderList() {
    const list = document.getElementById('waste-list');
    const countEl = document.getElementById('count');
    const filterSes = document.getElementById('filter-ses').value;
    const filterYear = document.getElementById('filter-year').value;

    let filtered = allRecords.filter(r => {
        if (currentUser.ses !== 'all' && r.sesName !== currentUser.ses) return false;
        if (filterSes && r.sesName !== filterSes) return false;
        if (filterYear && r.year !== parseInt(filterYear)) return false;
        return true;
    });

    countEl.textContent = filtered.length;

    if (filtered.length === 0) {
        list.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">Нет записей по выбранным фильтрам</div>';
        return;
    }

    const operationNames = {
        'formation': '📦 Образование',
        'transfer': '🚚 Передача',
        'received': '📥 Получение'
    };

    const role = ROLES[currentUser.role];

    list.innerHTML = filtered.map(r => `
        <div class="waste-item">
            <div class="title">${r.sesName} — ${operationNames[r.operation] || r.operation}</div>
            <div class="details">
                <strong>${r.wasteTypeName}</strong><br>
                ФККО: ${r.wasteCode} | ${r.wasteClass} класс опасности<br>
                📦 ${r.amount.toFixed(4)} т | 📅 ${r.date}<br>
                📍 ${r.place || '—'} ${r.doc ? '| 📄 ' + r.doc : ''}<br>
                👤 ${r.createdBy || '—'}
            </div>
            ${role.canDelete ? 
                `<button class="delete-btn" onclick="deleteRecord(${r.id})">🗑 Удалить</button>` : ''}
        </div>
    `).join('');
}

async function deleteRecord(id) {
    if (!confirm('Удалить запись? Это действие нельзя отменить.')) return;
    try {
        await dbDelete(STORE_RECORDS, id);
        await loadAllData();
        renderList();
    } catch (err) {
        alert('Ошибка: ' + err);
    }
}
window.deleteRecord = deleteRecord;

document.getElementById('filter-ses').addEventListener('change', renderList);
document.getElementById('filter-year').addEventListener('change', renderList);

// ============================================
// ЭКСПОРТ В EXCEL
// ============================================

document.getElementById('export-excel').addEventListener('click', () => {
    const filterSes = document.getElementById('filter-ses').value;
    const filterYear = document.getElementById('filter-year').value;

    let data = allRecords.filter(r => {
        if (currentUser.ses !== 'all' && r.sesName !== currentUser.ses) return false;
        if (filterSes && r.sesName !== filterSes) return false;
        if (filterYear && r.year !== parseInt(filterYear)) return false;
        return true;
    });

    const operationNames = {
        'formation': 'Образование',
        'transfer': 'Передача',
        'received': 'Получение'
    };

    const exportData = data.map(r => ({
        'Дата': r.date,
        'СЭС (объект НВОС)': r.sesName,
        'Операция': operationNames[r.operation] || r.operation,
        'Наименование отхода': r.wasteTypeName,
        'Код ФККО': r.wasteCode,
        'Класс опасности': r.wasteClass,
        'Количество (т)': Number(r.amount.toFixed(4)),
        'Площадка/Подрядчик': r.place || '',
        'Документ-основание': r.doc || '',
        'Комментарий': r.comment || '',
        'Внёс': r.createdBy || ''
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Журнал операций');

    ws['!cols'] = [
        {wch:12}, {wch:38}, {wch:14}, {wch:45}, {wch:22}, {wch:10}, 
        {wch:12}, {wch:28}, {wch:18}, {wch:30}, {wch:15}
    ];

    const filename = `Журнал_отходов_${filterYear || 'все'}_${currentUser.user}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, filename);
});

// ============================================
// ДАШБОРД ЛИМИТОВ НООЛР
// ============================================

function renderLimitsDashboard() {
    const dashboard = document.getElementById('limits-dashboard');
    const year = parseInt(document.getElementById('limits-year').value);

    const limitKeys = Object.keys(limitsData);
    if (limitKeys.length === 0) {
        dashboard.innerHTML = '<p style="color:#999;padding:20px;">Лимиты НООЛР не установлены. Перейдите во вкладку "⚙️ Лимиты/Польз." для добавления.</p>';
        return;
    }

    let html = '<p style="font-size:13px;color:#666;margin-bottom:12px;">Данные нарастающим итогом с 01.01.' + year + '</p>';

    // Группируем по СЭС
    const bySes = {};
    limitKeys.forEach(key => {
        const [sesName, classNum] = key.split('_');
        if (!bySes[sesName]) bySes[sesName] = [];
        bySes[sesName].push({ class: parseInt(classNum), limit: limitsData[key] });
    });

    Object.keys(bySes).sort().forEach(sesName => {
        // Фильтр по СЭС пользователя
        if (currentUser.ses !== 'all' && sesName !== currentUser.ses) return;

        html += `<h3 style="margin-top:16px;">${sesName}</h3>`;

        bySes[sesName].sort((a, b) => a.class - b.class).forEach(item => {
            const current = getCurrentTotal(sesName, item.class, year);
            const percent = (current / item.limit.value) * 100;

            let barClass = '';
            if (percent >= 100) barClass = 'danger';
            else if (percent >= 80) barClass = 'warning';

            const statusText = percent >= 100 ? '🚫 ПРЕВЫШЕН' : 
                              percent >= 80 ? '⚠️ КРИТИЧНО' : '✅ НОРМА';

            html += `
                <div class="limit-card">
                    <div class="limit-info">
                        <span><strong>${item.class} класс опасности</strong> ${statusText}</span>
                        <span>${current.toFixed(4)} / ${item.limit.value.toFixed(4)} т</span>
                    </div>
                    <div class="limit-bar">
                        <div class="limit-bar-fill ${barClass}" style="width:${Math.min(percent, 100)}%">
                            ${percent.toFixed(1)}%
                        </div>
                    </div>
                </div>
            `;
        });
    });

    dashboard.innerHTML = html;
}

document.getElementById('limits-year').addEventListener('change', renderLimitsDashboard);

// ============================================
// АДМИН: УПРАВЛЕНИЕ ЛИМИТАМИ
// ============================================

document.getElementById('set-limit-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!ROLES[currentUser.role].canEditLimits) {
        alert('У вас нет прав для изменения лимитов');
        return;
    }

    const ses = document.getElementById('limit-ses').value;
    const cls = document.getElementById('limit-class').value;
    const value = parseFloat(document.getElementById('limit-value').value);
    const key = `${ses}_${cls}`;

    try {
        await dbPut(STORE_LIMITS, {
            key,
            sesName: ses,
            class: parseInt(cls),
            value,
            updatedAt: new Date().toISOString(),
            updatedBy: currentUser.user
        });
        alert(`✅ Лимит сохранён: ${ses}, ${cls} класс, ${value.toFixed(4)} т/год`);
        await loadAllData();
        renderLimitsAdmin();
        document.getElementById('set-limit-form').reset();
    } catch (err) {
        alert('Ошибка: ' + err);
    }
});

function renderLimitsAdmin() {
    const list = document.getElementById('limits-list-admin');
    const keys = Object.keys(limitsData).sort();

    if (keys.length === 0) {
        list.innerHTML = '<p style="color:#999;">Лимиты не установлены</p>';
        return;
    }

    list.innerHTML = keys.map(key => {
        const l = limitsData[key];
        return `
            <div class="limit-admin-item">
                <span><strong>${l.sesName}</strong> — ${l.class} класс: ${l.value.toFixed(4)} т/год</span>
                ${ROLES[currentUser.role].canEditLimits ? 
                    `<button class="delete-limit" onclick="deleteLimit('${key}')">🗑</button>` : ''}
            </div>
        `;
    }).join('');
}

async function deleteLimit(key) {
    if (!confirm('Удалить этот лимит?')) return;
    try {
        await dbDelete(STORE_LIMITS, key);
        delete limitsData[key];
        renderLimitsAdmin();
    } catch (err) {
        alert('Ошибка: ' + err);
    }
}
window.deleteLimit = deleteLimit;

// ============================================
// ОТЧЁТЫ ПО ПРИКАЗУ №227 (Приложения 1-4)
// ============================================

document.querySelectorAll('.btn-report').forEach(btn => {
    btn.addEventListener('click', () => {
        const reportType = btn.dataset.report;
        generateReport(reportType);
    });
});

function generateReport(type) {
    const year = parseInt(document.getElementById('report-year').value);

    const filtered = allRecords.filter(r => 
        r.year === year && 
        (currentUser.ses === 'all' || r.sesName === currentUser.ses)
    );

    let html = '';
    let filename = '';
    let exportData = [];

    if (type === 'app1') {
        // Приложение 1: Перечень образующихся видов отходов
        const grouped = {};
        filtered.forEach(r => {
            if (!grouped[r.wasteCode]) {
                grouped[r.wasteCode] = r;
            }
        });

        html = '<h3>Приложение №1 — Перечень образующихся видов отходов</h3>';
        html += '<p style="font-size:13px;color:#666;">за ' + year + ' год</p>';
        html += '<div class="report-table-wrapper"><table class="tp-table"><thead><tr>';
        html += '<th>№</th><th>Наименование вида отхода</th><th>Код ФККО</th><th>Класс опасности</th>';
        html += '</tr></thead><tbody>';

        let idx = 1;
        Object.values(grouped).forEach(r => {
            html += `<tr><td>${idx++}</td><td class="name-cell">${r.wasteTypeName}</td><td>${r.wasteCode}</td><td>${r.wasteClass}</td></tr>`;
            exportData.push({
                '№': idx - 1,
                'Наименование': r.wasteTypeName,
                'Код ФККО': r.wasteCode,
                'Класс опасности': r.wasteClass
            });
        });

        html += '</tbody></table></div>';
        filename = `Приложение1_Перечень_${year}.xlsx`;

    } else if (type === 'app2') {
        // Приложение 2: Обобщённые данные
        const grouped = {};
        filtered.forEach(r => {
            const key = r.wasteCode;
            if (!grouped[key]) {
                grouped[key] = { 
                    name: r.wasteTypeName, code: r.wasteCode, class: r.wasteClass,
                    formed: 0, transferred: 0, received: 0 
                };
            }
            if (r.operation === 'formation') grouped[key].formed += r.amount;
            if (r.operation === 'transfer') grouped[key].transferred += r.amount;
            if (r.operation === 'received') grouped[key].received += r.amount;
        });

        html = '<h3>Приложение №2 — Обобщённые данные учёта в области обращения с отходами</h3>';
        html += '<p style="font-size:13px;color:#666;">за ' + year + ' год (нарастающий итог)</p>';
        html += '<div class="report-table-wrapper"><table class="tp-table"><thead><tr>';
        html += '<th>№</th><th>Наименование</th><th>Код ФККО</th><th>Класс</th>';
        html += '<th>Образовано (т)</th><th>Передано (т)</th><th>Получено (т)</th><th>Остаток (т)</th>';
        html += '</tr></thead><tbody>';

        let totalFormed = 0, totalTransferred = 0, totalReceived = 0;
        let idx = 1;
        Object.values(grouped).forEach(r => {
            const remainder = r.formed - r.transferred + r.received;
            totalFormed += r.formed;
            totalTransferred += r.transferred;
            totalReceived += r.received;
            html += `<tr><td>${idx++}</td><td class="name-cell">${r.name}</td><td>${r.code}</td><td>${r.class}</td>`;
            html += `<td class="number">${r.formed.toFixed(4)}</td><td class="number">${r.transferred.toFixed(4)}</td>`;
            html += `<td class="number">${r.received.toFixed(4)}</td><td class="number"><strong>${remainder.toFixed(4)}</strong></td></tr>`;
            exportData.push({
                '№': idx - 1, 'Наименование': r.name, 'Код ФККО': r.code, 'Класс': r.class,
                'Образовано (т)': Number(r.formed.toFixed(4)),
                'Передано (т)': Number(r.transferred.toFixed(4)),
                'Получено (т)': Number(r.received.toFixed(4)),
                'Остаток (т)': Number(remainder.toFixed(4))
            });
        });

        const totalRemainder = totalFormed - totalTransferred + totalReceived;
        html += `<tr class="total-row"><td colspan="4">ИТОГО</td>`;
        html += `<td class="number">${totalFormed.toFixed(4)}</td><td class="number">${totalTransferred.toFixed(4)}</td>`;
        html += `<td class="number">${totalReceived.toFixed(4)}</td><td class="number">${totalRemainder.toFixed(4)}</td></tr>`;
        html += '</tbody></table></div>';
        filename = `Приложение2_Обобщённые_${year}.xlsx`;

    } else if (type === 'app3') {
        // Приложение 3: Переданные отходы
        const transfers = filtered.filter(r => r.operation === 'transfer');
        html = '<h3>Приложение №3 — Данные учёта переданных другим лицам отходов</h3>';
        html += '<p style="font-size:13px;color:#666;">за ' + year + ' год</p>';
        html += '<div class="report-table-wrapper"><table class="tp-table"><thead><tr>';
        html += '<th>№</th><th>Дата</th><th>СЭС</th><th>Наименование</th><th>Код ФККО</th><th>Класс</th>';
        html += '<th>Количество (т)</th><th>Подрядчик</th><th>Документ</th>';
        html += '</tr></thead><tbody>';

        let total = 0;
        transfers.forEach((r, i) => {
            total += r.amount;
            html += `<tr><td>${i+1}</td><td>${r.date}</td><td>${r.sesName}</td><td class="name-cell">${r.wasteTypeName}</td>`;
            html += `<td>${r.wasteCode}</td><td>${r.wasteClass}</td><td class="number">${r.amount.toFixed(4)}</td>`;
            html += `<td>${r.place || '—'}</td><td>${r.doc || '—'}</td></tr>`;
            exportData.push({
                '№': i+1, 'Дата': r.date, 'СЭС': r.sesName, 'Наименование': r.wasteTypeName,
                'Код ФККО': r.wasteCode, 'Класс': r.wasteClass,
                'Количество (т)': Number(r.amount.toFixed(4)),
                'Подрядчик': r.place || '', 'Документ': r.doc || ''
            });
        });

        html += `<tr class="total-row"><td colspan="6">ИТОГО</td><td class="number">${total.toFixed(4)}</td><td colspan="2"></td></tr>`;
        html += '</tbody></table></div>';
        filename = `Приложение3_Переданные_${year}.xlsx`;

    } else if (type === 'app4') {
        // Приложение 4: Полученные отходы
        const received = filtered.filter(r => r.operation === 'received');
        html = '<h3>Приложение №4 — Данные учёта полученных от других лиц отходов</h3>';
        html += '<p style="font-size:13px;color:#666;">за ' + year + ' год</p>';
        html += '<div class="report-table-wrapper"><table class="tp-table"><thead><tr>';
        html += '<th>№</th><th>Дата</th><th>СЭС</th><th>Наименование</th><th>Код ФККО</th><th>Класс</th>';
        html += '<th>Количество (т)</th><th>От кого</th><th>Документ</th>';
        html += '</tr></thead><tbody>';

        let total = 0;
        received.forEach((r, i) => {
            total += r.amount;
            html += `<tr><td>${i+1}</td><td>${r.date}</td><td>${r.sesName}</td><td class="name-cell">${r.wasteTypeName}</td>`;
            html += `<td>${r.wasteCode}</td><td>${r.wasteClass}</td><td class="number">${r.amount.toFixed(4)}</td>`;
            html += `<td>${r.place || '—'}</td><td>${r.doc || '—'}</td></tr>`;
            exportData.push({
                '№': i+1, 'Дата': r.date, 'СЭС': r.sesName, 'Наименование': r.wasteTypeName,
                'Код ФККО': r.wasteCode, 'Класс': r.wasteClass,
                'Количество (т)': Number(r.amount.toFixed(4)),
                'От кого': r.place || '', 'Документ': r.doc || ''
            });
        });

        html += `<tr class="total-row"><td colspan="6">ИТОГО</td><td class="number">${total.toFixed(4)}</td><td colspan="2"></td></tr>`;
        html += '</tbody></table></div>';
        filename = `Приложение4_Полученные_${year}.xlsx`;
    }

    document.getElementById('report-content').innerHTML = html + 
        `<button class="btn-secondary" onclick="downloadReport('${filename}', ${JSON.stringify(exportData).replace(/"/g, '&quot;')})">📥 Скачать Excel</button>`;

    // Сохраняем данные для экспорта
    window._lastExportData = exportData;
    window._lastExportFilename = filename;
}

function downloadReport(filename, data) {
    if (!window._lastExportData || window._lastExportData.length === 0) {
        alert('Нет данных для экспорта');
        return;
    }
    const ws = XLSX.utils.json_to_sheet(window._lastExportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Отчёт');
    XLSX.writeFile(wb, filename);
}
window.downloadReport = downloadReport;

// ============================================
// ФОРМА 2-ТП (ОТХОДЫ) С НАРАСТАЮЩИМ ИТОГОМ
// ============================================

document.getElementById('generate-2tp').addEventListener('click', generate2TP);
document.getElementById('export-2tp').addEventListener('click', export2TP);

let current2TPData = [];

function generate2TP() {
    const year = parseInt(document.getElementById('tp-year').value);
    const period = document.getElementById('tp-period').value;
    const filterSes = document.getElementById('tp-ses').value;

    // Определяем конечную дату периода (нарастающий итог с начала года)
    const periodEndDates = {
        'q2': `${year}-03-31`,
        'q3': `${year}-06-30`,
        'q4': `${year}-09-30`,
        'year': `${year}-12-31`
    };
    const endDate = periodEndDates[period];
    const startDate = `${year}-01-01`;

    // Фильтруем: нарастающий итог с 01.01 по конец периода
    const filtered = allRecords.filter(r => 
        r.year === year && 
        r.date >= startDate && 
        r.date <= endDate &&
        (currentUser.ses === 'all' || r.sesName === currentUser.ses) &&
        (filterSes === 'all' || r.sesName === filterSes)
    );

    // Группируем по коду ФККО
    const grouped = {};
    filtered.forEach(r => {
        if (!grouped[r.wasteCode]) {
            grouped[r.wasteCode] = {
                name: r.wasteTypeName,
                code: r.wasteCode,
                class: r.wasteClass,
                formed: 0,
                utilized: 0,       // использовано
                neutralized: 0,    // обезврежено
                stored: 0,         // хранится
                buried: 0,         // захоронено
                transferred: 0     // передано
            };
        }
        if (r.operation === 'formation') grouped[r.wasteCode].formed += r.amount;
        if (r.operation === 'transfer') grouped[r.wasteCode].transferred += r.amount;
    });

    current2TPData = Object.values(grouped).sort((a, b) => a.code.localeCompare(b.code));

    // Рендер таблицы
    let html = `<h3>Форма 2-ТП (отходы)</h3>`;
    html += `<p style="font-size:13px;color:#666;">` +
            `Отчётный период: <strong>${getPeriodName(period)} ${year} г.</strong> (нарастающий итог с 01.01.${year} по ${endDate})<br>` +
            `СЭС: ${filterSes === 'all' ? 'Все объекты' : filterSes}</p>`;
    html += '<div class="report-table-wrapper"><table class="tp-table"><thead><tr>';
    html += '<th>Код ФККО</th><th>Наименование отхода</th><th>Класс</th>';
    html += '<th>Образовано</th><th>Использовано</th><th>Обезврежено</th>';
    html += '<th>Хранится</th><th>Захоронено</th><th>Передано</th><th>Остаток</th>';
    html += '</tr></thead><tbody>';

    let totalFormed = 0, totalUtilized = 0, totalNeutralized = 0;
    let totalStored = 0, totalBuried = 0, totalTransferred = 0;

    current2TPData.forEach(r => {
        const remainder = r.formed - r.utilized - r.neutralized - r.stored - r.buried - r.transferred;
        totalFormed += r.formed;
        totalUtilized += r.utilized;
        totalNeutralized += r.neutralized;
        totalStored += r.stored;
        totalBuried += r.buried;
        totalTransferred += r.transferred;

        // Подсветка если остаток отрицательный (аномалия)
        const rowClass = remainder < 0 ? 'over-limit' : '';

        html += `<tr class="${rowClass}">`;
        html += `<td>${r.code}</td>`;
        html += `<td class="name-cell">${r.name}</td>`;
        html += `<td>${r.class}</td>`;
        html += `<td class="number">${r.formed.toFixed(4)}</td>`;
        html += `<td class="number">${r.utilized.toFixed(4)}</td>`;
        html += `<td class="number">${r.neutralized.toFixed(4)}</td>`;
        html += `<td class="number">${r.stored.toFixed(4)}</td>`;
        html += `<td class="number">${r.buried.toFixed(4)}</td>`;
        html += `<td class="number">${r.transferred.toFixed(4)}</td>`;
        html += `<td class="number"><strong>${remainder.toFixed(4)}</strong></td>`;
        html += `</tr>`;
    });

    const totalRemainder = totalFormed - totalUtilized - totalNeutralized - totalStored - totalBuried - totalTransferred;

    html += `<tr class="total-row">`;
    html += `<td colspan="3">ИТОГО</td>`;
    html += `<td class="number">${totalFormed.toFixed(4)}</td>`;
    html += `<td class="number">${totalUtilized.toFixed(4)}</td>`;
    html += `<td class="number">${totalNeutralized.toFixed(4)}</td>`;
    html += `<td class="number">${totalStored.toFixed(4)}</td>`;
    html += `<td class="number">${totalBuried.toFixed(4)}</td>`;
    html += `<td class="number">${totalTransferred.toFixed(4)}</td>`;
    html += `<td class="number">${totalRemainder.toFixed(4)}</td>`;
    html += `</tr>`;
    html += '</tbody></table></div>';

    html += `<p style="font-size:12px;color:#666;margin-top:12px;">` +
            `ℹ️ Все значения в тоннах с точностью до 4 знаков после запятой (согласно п.12 Приказа №227 для масс &lt; 0,001 т).<br>` +
            `Остаток = Образовано − Использовано − Обезврежено − Хранится − Захоронено − Передано</p>`;

    document.getElementById('tp2-content').innerHTML = html;
}

function getPeriodName(period) {
    const names = {
        'year': 'год', 'q2': '1 квартал', 'q3': 'полугодие', 'q4': '9 месяцев'
    };
    return names[period];
}

function export2TP() {
    if (current2TPData.length === 0) {
        alert('Сначала нажмите "🔄 Сформировать"');
        return;
    }

    const year = document.getElementById('tp-year').value;
    const period = document.getElementById('tp-period').value;
    const filterSes = document.getElementById('tp-ses').value;

    const exportData = current2TPData.map(r => {
        const remainder = r.formed - r.utilized - r.neutralized - r.stored - r.buried - r.transferred;
        return {
            'Код ФККО': r.code,
            'Наименование отхода': r.name,
            'Класс опасности': r.class,
            'Образовано (т)': Number(r.formed.toFixed(4)),
            'Использовано (т)': Number(r.utilized.toFixed(4)),
            'Обезврежено (т)': Number(r.neutralized.toFixed(4)),
            'Хранится (т)': Number(r.stored.toFixed(4)),
            'Захоронено (т)': Number(r.buried.toFixed(4)),
            'Передано (т)': Number(r.transferred.toFixed(4)),
            'Остаток (т)': Number(remainder.toFixed(4))
        };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '2-ТП отходы');
    ws['!cols'] = [
        {wch:20}, {wch:45}, {wch:8}, {wch:14}, {wch:14}, 
        {wch:14}, {wch:12}, {wch:14}, {wch:14}, {wch:14}
    ];

    const filename = `2-ТП_отходы_${getPeriodName(period)}_${year}_${filterSes === 'all' ? 'все_СЭС' : 'СЭС'}.xlsx`;
    XLSX.writeFile(wb, filename);
}

// ============================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================

function fillSelect(selectId, items, preselect = null, addAll = false) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = '';

    if (addAll) {
        const opt = document.createElement('option');
        opt.value = 'all';
        opt.textContent = '-- Все --';
        select.appendChild(opt);
    } else {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '-- Выберите --';
        select.appendChild(opt);
    }

    items.forEach((item, idx) => {
        const option = document.createElement('option');
        if (typeof item === 'object') {
            option.value = idx;
            option.textContent = `${item.name} (ФККО: ${item.code}, ${item.danger} кл.)`;
        } else {
            option.value = item;
            option.textContent = item;
        }
        if (preselect && item === preselect) {
            option.selected = true;
        }
        select.appendChild(option);
    });
}

// Оффлайн-статус
function updateOnlineStatus() {
    const status = document.getElementById('status');
    if (navigator.onLine) {
        status.textContent = '● Онлайн';
        status.style.background = 'rgba(255,255,255,0.2)';
    } else {
        status.textContent = '○ Оффлайн (локально)';
        status.style.background = '#f57c00';
    }
}
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);

// Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
        .then(() => console.log('✅ SW registered'))
        .catch(err => console.error('SW error:', err));
}

// ============================================
// ЗАПУСК
// ============================================

(async function startApp() {
    try {
        await initDB();
        updateOnlineStatus();
        await autoLogin();
    } catch (e) {
        console.error('Ошибка запуска:', e);
    }
})();
