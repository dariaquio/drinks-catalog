console.log('app.js підключено');

const isQuick = time => time <= 5;

const shorten = (text, n) => text.length > n ? text.slice(0, n).trim() + '…' : text;

function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function createMetaItem(icon, hiddenLabel, value) {
    const item = createEl('span', 'meta-item');
    const iconEl = createEl('span', 'meta-icon', icon);
    iconEl.setAttribute('aria-hidden', 'true');
    item.append(iconEl, ' ', createEl('span', 'visually-hidden', hiddenLabel), ` ${value}`);
    return item;
}

function cloneTemplate(id) {
    return document.querySelector(`#${id}`).content.cloneNode(true);
}

function createDrinkCard(drink, actions = []) {
    const card = createEl('article', 'card');
    if (drink.timeMinutes) card.dataset.time = drink.timeMinutes;
    card.dataset.type = drink.type;
    card.dataset.id = drink.id;
    if (!drink.alcohol) card.classList.add('non-alcoholic');
    if (drink.timeMinutes && isQuick(drink.timeMinutes)) card.classList.add('quick');

    const img = document.createElement('img');
    img.src = drink.image;
    img.alt = drink.alt;
    img.loading = 'lazy';

    const badgeWrap = createEl('p', 'card__badge');
    badgeWrap.append(createEl('span', `badge badge--${drink.type}`, TYPE_LABELS[drink.type]));

    const meta = createEl('p', 'card__meta');
    if (drink.timeMinutes) {
        meta.append(createMetaItem('⏱', 'Час приготування:', `${drink.timeMinutes} хв`));
    }
    meta.append(createMetaItem('📶', 'Складність:', drink.difficulty));

    const link = createEl('a', 'details-link', 'Детальніше');
    link.href = `#/cocktails/${encodeURIComponent(drink.apiId)}`;
    link.setAttribute('data-link', '');

    const footer = createEl('div', 'card__actions');
    footer.append(link);
    if (actions.includes('save')) {
        const saveBtn = createEl('button', 'btn-secondary save-btn', '♡ Зберегти рецепт');
        saveBtn.type = 'button';
        saveBtn.dataset.id = drink.id;
        footer.append(saveBtn);
    }
    if (actions.includes('delete')) {
        const deleteBtn = createEl('button', 'btn-danger delete-btn', 'Видалити');
        deleteBtn.type = 'button';
        deleteBtn.dataset.id = drink.id;
        footer.append(deleteBtn);
    }

    card.append(img, badgeWrap, createEl('h3', '', drink.name), meta,
        createEl('p', 'card__desc', drink.description), footer);
    return card;
}

function renderDrinks(list, container, actions = []) {
    container.innerHTML = '';
    for (const drink of list) {
        container.append(createDrinkCard(drink, actions));
    }
}

function showDetails(drink, container = document.querySelector('#details-content')) {
    container.innerHTML = '';                     

    const article = createEl('article', 'details-card');
    article.insertAdjacentHTML('afterbegin', createGlassMarkup());

    const meta = createEl('p', 'card__meta',
        `${drink.timeMinutes ? `⏱ ${drink.timeMinutes} хв · ` : ''}${TYPE_LABELS[drink.type]}`);
    article.append(createEl('h3', '', drink.name), meta);

    function appendList(title, tag, items) {
        if (!items.length) return;
        const list = document.createElement(tag);
        items.forEach(item => list.append(createEl('li', '', item)));
        article.append(createEl('h4', '', title), list);
    }

    appendList('Інгредієнти', 'ul', drink.ingredients);
    appendList('Кроки приготування', 'ol', drink.steps);

    if (drink.instructions) {
        article.append(
            createEl('h4', '', 'Спосіб приготування'),
            createEl('p', 'details-instructions', drink.instructions)
        );
    }

    container.append(article);
    startPour(container, drink);
}

const USE_LOCAL_API = location.port === '3000';
const API_URL = '/api/cocktails';
const PUBLIC_API = 'https://www.thecocktaildb.com/api/json/v1/1';
const searchUrl = query => USE_LOCAL_API
    ? `${API_URL}?search=${encodeURIComponent(query)}`
    : `${PUBLIC_API}/search.php?s=${encodeURIComponent(query)}`;
const lookupUrl = id => USE_LOCAL_API
    ? `${API_URL}/${encodeURIComponent(id)}`
    : `${PUBLIC_API}/lookup.php?i=${encodeURIComponent(id)}`;
const DEFAULT_QUERY = USE_LOCAL_API ? '' : 'margarita';  

function mapApiDrink(apiDrink) {
    const ingredients = [];
    for (let i = 1; i <= 15; i++) {
        const ingredient = apiDrink[`strIngredient${i}`];
        const measure = apiDrink[`strMeasure${i}`];
        if (ingredient) {
            ingredients.push(measure ? `${ingredient} — ${measure.trim()}` : ingredient);
        }
    }
    const alcohol = apiDrink.strAlcoholic === 'Alcoholic';
    const instructions = apiDrink.strInstructions || '';
    return {
        id: `api-${apiDrink.idDrink}`,
        apiId: apiDrink.idDrink,
        name: apiDrink.strDrink,
        type: alcohol ? 'alco' : 'non-alco',
        alcohol,
        timeMinutes: null,
        difficulty: apiDrink.strCategory || 'Коктейль',
        image: apiDrink.strDrinkThumb || PLACEHOLDER_IMAGE,
        alt: `Коктейль ${apiDrink.strDrink}`,
        description: shorten(instructions, 110),
        ingredients,
        steps: [],
        instructions,
    };
}

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        const error = new Error(`Сервер відповів кодом ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return response.json();
}

function describeFetchError(error) {
    return error instanceof TypeError
        ? 'Немає з’єднання з сервером рецептів. Перевірте інтернет і натисніть «Оновити».'
        : 'Сервіс рецептів тимчасово недоступний. Спробуйте пізніше.';
}

function toSavedRecord(drink) {
    return {
        id: drink.apiId,
        name: drink.name,
        ingredients: drink.ingredients,
        instructions: drink.instructions,
        image: drink.image,
        category: drink.difficulty,
        alcohol: drink.alcohol,
        savedAt: new Date().toISOString(),
    };
}

function fromSavedRecord(record) {
    return {
        id: `saved-${record.id}`,
        apiId: record.id,
        name: record.name,
        type: record.alcohol ? 'alco' : 'non-alco',
        alcohol: record.alcohol,
        timeMinutes: null,
        difficulty: record.category || 'Коктейль',
        image: record.image || PLACEHOLDER_IMAGE,
        alt: `Коктейль ${record.name}`,
        description: shorten(record.instructions || '', 110),
        ingredients: record.ingredients || [],
        steps: [],
        instructions: record.instructions || '',
    };
}

async function saveCocktail(drink, button) {
    try {
        const exists = await getItem(drink.apiId);
        if (exists) {
            await updateItem(toSavedRecord(drink));
            button.textContent = '✔ Оновлено';
        } else {
            await addItem(toSavedRecord(drink));
            button.textContent = '✔ Збережено';
        }
    } catch (error) {
        console.error('Не вдалося зберегти рецепт:', error);
        button.textContent = 'Помилка збереження';
    }
}

const customDrinks = loadFromLocalStorage();
console.log(`localStorage: відновлено власних рецептів — ${customDrinks.length}`);

function renderHomeView(container, params, query) {
    container.append(cloneTemplate('home-template'));

    const type = query.get('type') || 'all';
    const app = createCatalogApp([...initialDrinks, ...customDrinks], drink => showDetails(drink), type);
    const catalog = app.mount(container.querySelector('#catalog-app'));

    initAddForm(container, catalog);
    initApiSearch(container, query.get('q') || DEFAULT_QUERY);

    if (query.get('type')) {
        container.querySelector('#recipes')?.scrollIntoView();
    }
    return () => app.unmount();
}

async function renderCocktailView(container, params) {
    const back = createEl('a', 'back-link', '← До каталогу');
    back.href = '#/';
    back.setAttribute('data-link', '');
    const status = createEl('p', 'api-status is-loading', 'Завантаження рецепта…');
    container.append(back, status);

    let drink = null;
    let fromOffline = false;
    try {
        const data = await fetchJson(lookupUrl(params.id));
        if (Array.isArray(data.drinks) && data.drinks.length > 0) {
            drink = mapApiDrink(data.drinks[0]);
        }
    } catch (error) {
        console.warn('API недоступне, шукаємо рецепт у збережених (IndexedDB):', error);
    }

    if (!drink) {
        try {
            const record = await getItem(params.id);
            if (record) {
                drink = fromSavedRecord(record);
                fromOffline = true;
            }
        } catch (error) {
            console.error('IndexedDB недоступна:', error);
        }
    }

    status.remove();

    if (!drink) {
        const error = createEl('p', 'api-error', 'Рецепт не знайдено або немає з’єднання з інтернетом.');
        container.append(error);
        return;
    }

    document.title = `${drink.name} — Каталог рецептів напоїв`;
    const page = createEl('section', 'detail-page');
    const left = createEl('div', 'detail-page__media');
    const img = document.createElement('img');
    img.className = 'detail-page__image';
    img.src = drink.image;
    img.alt = drink.alt;
    left.append(createEl('h2', '', drink.name), img);

    const saveBtn = createEl('button', 'btn-secondary save-btn', '♡ Зберегти рецепт');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => saveCocktail(drink, saveBtn));
    left.append(saveBtn);
    if (fromOffline) {
        left.append(createEl('p', 'offline-note', '📴 Немає зв’язку з API — показано збережену копію з IndexedDB.'));
    }

    const right = createEl('div', 'detail-page__info');
    page.append(left, right);
    container.append(page);
    showDetails(drink, right);      
}

async function renderSavedView(container) {
    container.append(cloneTemplate('saved-template'));
    const list = container.querySelector('#saved-list');
    const status = container.querySelector('#saved-status');
    const errorEl = container.querySelector('#saved-error');
    let savedDrinks = [];

    async function refresh() {
        try {
            const records = await getAllItems();
            savedDrinks = records.map(fromSavedRecord);
            renderDrinks(savedDrinks, list, ['delete']);
            status.textContent = records.length
                ? `Збережено рецептів: ${records.length}`
                : 'Поки що немає збережених рецептів. Натисніть «♡ Зберегти рецепт» на картці коктейлю.';
        } catch (error) {
            console.error('IndexedDB недоступна:', error);
            errorEl.textContent = 'Збереження рецептів недоступне в цьому браузері (можливо, увімкнено приватний режим).';
            errorEl.hidden = false;
        }
    }

    list.addEventListener('click', async event => {
        const deleteBtn = event.target.closest('.delete-btn');
        if (!deleteBtn) return;
        const drink = savedDrinks.find(d => d.id === deleteBtn.dataset.id);
        if (!drink) return;
        try {
            await deleteItem(drink.apiId);
            await refresh();
        } catch (error) {
            console.error('Не вдалося видалити рецепт:', error);
        }
    });

    await refresh();
}

function renderNotFoundView(container, path) {
    const box = createEl('section', 'not-found');
    const home = createEl('a', 'btn', 'На головну');
    home.href = '#/';
    home.setAttribute('data-link', '');
    box.append(
        createEl('p', 'not-found__code', '404'),
        createEl('h2', '', 'Сторінку не знайдено'),
        createEl('p', '', `Адреса «${path}» не існує в каталозі.`),
        home
    );
    container.append(box);
    document.title = 'Не знайдено — Каталог рецептів напоїв';
}

const routes = [
    { path: '/', name: 'home', title: 'Каталог', view: renderHomeView },
    { path: '/cocktails/:id', name: 'details', title: 'Рецепт', view: renderCocktailView },
    { path: '/saved', name: 'saved', title: 'Збережені рецепти', view: renderSavedView },
];


function initAddForm(root, catalog) {
    const addForm = root.querySelector('#add-form');
    const nameInput = root.querySelector('#drink-name');
    const typeSelect = root.querySelector('#drink-type');
    const timeInput = root.querySelector('#drink-time');
    const instructionsInput = root.querySelector('#drink-instructions');
    const alcoholCheckbox = root.querySelector('#drink-alcohol');
    const formMessage = root.querySelector('#add-form-message');

    function showFieldError(input, message) {
        input.setCustomValidity(message);
        input.classList.toggle('is-invalid', message !== '');
        root.querySelector(`#${input.id}-error`).textContent = message;
    }

    function validateTime() {
        const value = timeInput.value;
        if (value === '') {
            showFieldError(timeInput, 'Вкажіть час приготування');
        } else if (Number(value) <= 0) {
            showFieldError(timeInput, 'Час приготування має бути більшим за 0 хвилин');
        } else if (!Number.isInteger(Number(value))) {
            showFieldError(timeInput, 'Вкажіть ціле число хвилин');
        } else {
            showFieldError(timeInput, '');
        }
    }

    function validateName() {
        const name = nameInput.value.trim();
        if (name === '') {
            showFieldError(nameInput, 'Введіть назву напою');
        } else if (name.length < 2) {
            showFieldError(nameInput, 'Назва має містити щонайменше 2 символи');
        } else {
            showFieldError(nameInput, '');
        }
    }

    timeInput.addEventListener('input', validateTime);
    nameInput.addEventListener('input', validateName);

    addForm.addEventListener('submit', event => {
        event.preventDefault();
        validateName();
        validateTime();
        if (!addForm.checkValidity()) {
            addForm.reportValidity();
            formMessage.textContent = '';
            return;
        }

        const name = nameInput.value.trim();
        const newDrink = {
            id: Date.now(),
            slug: `custom-${Date.now()}`,
            name,
            type: typeSelect.value,
            alcohol: alcoholCheckbox.checked,
            timeMinutes: Number(timeInput.value),
            difficulty: 'Власний рецепт',
            image: PLACEHOLDER_IMAGE,
            alt: `Ілюстрація-заглушка для напою «${name}»`,
            description: 'Рецепт додано через форму.',
            ingredients: [],
            steps: [],
            instructions: instructionsInput.value.trim(),
        };

        catalog.addDrink(newDrink);
        customDrinks.push(newDrink);
        saveToLocalStorage(customDrinks);
        console.log('Додано рецепт:', newDrink);

        addForm.reset();
        formMessage.textContent = `Рецепт «${name}» додано до каталогу ✔`;
    });
}


function initApiSearch(root, initialQuery) {
    const apiList = root.querySelector('#api-list');
    const apiStatus = root.querySelector('#api-status');
    const apiError = root.querySelector('#api-error');
    const apiRefresh = root.querySelector('#api-refresh');
    let apiDrinks = [];
    let lastQuery = initialQuery;

    function setLoading(isLoading) {
        apiStatus.classList.toggle('is-loading', isLoading);
        apiRefresh.disabled = isLoading;
        if (isLoading) apiStatus.textContent = 'Завантаження…';
    }

    function showApiError(message) {
        apiError.textContent = message;
        apiError.hidden = message === '';
    }

    async function loadCocktails(query = lastQuery) {
        lastQuery = query;
        setLoading(true);
        showApiError('');
        try {
            const data = await fetchJson(searchUrl(query));
            console.log('Відповідь API:', data);

            if (!Array.isArray(data.drinks)) {
                apiDrinks = [];
                apiList.innerHTML = '';
                showApiError(`Рецептів за такою назвою не знайдено («${query}»).`);
                apiStatus.textContent = 'Знайдено: 0';
                return;
            }

            apiDrinks = data.drinks.map(mapApiDrink);
            renderDrinks(apiDrinks, apiList, ['save']);
            apiStatus.textContent = query
                ? `Знайдено коктейлів за запитом «${query}»: ${apiDrinks.length}`
                : `Усі рецепти з сервера: ${apiDrinks.length}`;
        } catch (error) {
            apiStatus.textContent = '';
            showApiError(describeFetchError(error));
            console.error('Помилка запиту до API:', error);
        } finally {
            setLoading(false);
        }
    }

    apiRefresh.addEventListener('click', () => loadCocktails());

    apiList.addEventListener('click', event => {
        const saveBtn = event.target.closest('.save-btn');
        if (!saveBtn) return;
        const drink = apiDrinks.find(d => String(d.id) === saveBtn.dataset.id);
        if (drink) saveCocktail(drink, saveBtn);
    });

    loadCocktails(initialQuery);
    if (initialQuery !== DEFAULT_QUERY) {
        root.querySelector('#cocktail-search').scrollIntoView();
    }
}


document.querySelector('#search-form').addEventListener('submit', event => {
    event.preventDefault();
    const query = document.querySelector('#search-drink').value.trim();
    if (query === '') return;
    navigate(`/?q=${encodeURIComponent(query)}`);
});


async function start() {
    try {
        await openDB();
        await migrateFromLocalStorage();
    } catch (error) {
        console.error('Помилка відкриття IndexedDB:', error);
    }
    router();                    
}

start();