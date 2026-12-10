console.log('app.js підключено');

const isQuick = time => time <= 5;

const detailsContent = document.querySelector('#details-content');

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
    link.href = '#recipe-details';
    link.dataset.id = drink.id;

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

function showDetails(drink) {
    const ingredients = drink.ingredients.length
        ? `<h4>Інгредієнти</h4><ul>${drink.ingredients.map(i => `<li>${i}</li>`).join('')}</ul>`
        : '';
    const steps = drink.steps.length
        ? `<h4>Кроки приготування</h4><ol>${drink.steps.map(s => `<li>${s}</li>`).join('')}</ol>`
        : '';
    const instructions = drink.instructions
        ? `<h4>Спосіб приготування</h4><p>${drink.instructions.replace(/\n/g, '<br>')}</p>`
        : '';

    detailsContent.innerHTML = `
        <article class="details-card">
            ${createGlassMarkup()}
            <h3>${drink.name}</h3>
            <p class="card__meta">${drink.timeMinutes ? `⏱ ${drink.timeMinutes} хв · ` : ''}${TYPE_LABELS[drink.type]}</p>
            ${ingredients}${steps}${instructions}
        </article>`;

    startPour(detailsContent, drink);
}

const customDrinks = loadFromLocalStorage();
console.log(`localStorage: відновлено власних рецептів — ${customDrinks.length}`);

const catalog = createCatalogApp([...initialDrinks, ...customDrinks], showDetails).mount('#catalog-app');
console.log('Vue-застосунок каталогу змонтовано');

document.querySelector('.main-nav').addEventListener('click', event => {
    const link = event.target.closest('a[data-filter]');
    if (!link) return;
    catalog.setTypeFilter(link.dataset.filter);
});


const addForm = document.querySelector('#add-form');
const nameInput = document.querySelector('#drink-name');
const typeSelect = document.querySelector('#drink-type');
const timeInput = document.querySelector('#drink-time');
const instructionsInput = document.querySelector('#drink-instructions');
const alcoholCheckbox = document.querySelector('#drink-alcohol');
const formMessage = document.querySelector('#add-form-message');

function showFieldError(input, message) {
    input.setCustomValidity(message);
    input.classList.toggle('is-invalid', message !== '');
    document.querySelector(`#${input.id}-error`).textContent = message;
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

const API_URL = 'https://www.thecocktaildb.com/api/json/v1/1/search.php';
const DEFAULT_QUERY = 'margarita';

const searchForm = document.querySelector('#search-form');
const searchInput = document.querySelector('#search-drink');
const apiList = document.querySelector('#api-list');
const apiStatus = document.querySelector('#api-status');
const apiError = document.querySelector('#api-error');
const apiRefresh = document.querySelector('#api-refresh');

let apiDrinks = [];              
let lastQuery = DEFAULT_QUERY;

const shorten = (text, n) => text.length > n ? text.slice(0, n).trim() + '…' : text;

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
        const url = `${API_URL}?s=${encodeURIComponent(query)}`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Сервер відповів кодом ${response.status}`);
        }

        const data = await response.json();
        console.log('Відповідь TheCocktailDB:', data);

        if (!Array.isArray(data.drinks)) {
            apiDrinks = [];
            apiList.innerHTML = '';
            showApiError(`Рецептів за такою назвою не знайдено («${query}»).`);
            apiStatus.textContent = 'Знайдено: 0';
            return;
        }

        apiDrinks = data.drinks.map(mapApiDrink);
        renderDrinks(apiDrinks, apiList, ['save']); 
        apiStatus.textContent = `Знайдено коктейлів за запитом «${query}»: ${apiDrinks.length}`;
    } catch (error) {
        apiStatus.textContent = '';
        if (error instanceof TypeError) {
            showApiError('Немає з’єднання з сервером рецептів. Перевірте інтернет і натисніть «Оновити».');
        } else {
            showApiError('Сервіс рецептів тимчасово недоступний. Спробуйте пізніше.');
        }
        console.error('Помилка запиту до API:', error);
    } finally {
        setLoading(false);
    }
}

searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const query = searchInput.value.trim();
    if (query === '') return;
    loadCocktails(query);
    document.querySelector('#cocktail-search').scrollIntoView({ behavior: 'smooth' });
});

apiRefresh.addEventListener('click', () => loadCocktails());

apiList.addEventListener('click', event => {
    const link = event.target.closest('.details-link');
    const saveBtn = event.target.closest('.save-btn');
    if (link) {
        const drink = apiDrinks.find(d => String(d.id) === link.dataset.id);
        if (drink) showDetails(drink);
    }
    if (saveBtn) {
        const drink = apiDrinks.find(d => String(d.id) === saveBtn.dataset.id);
        if (drink) saveCocktail(drink, saveBtn);
    }
});


const savedList = document.querySelector('#saved-list');
const savedStatus = document.querySelector('#saved-status');
const savedError = document.querySelector('#saved-error');
let savedDrinks = [];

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

function showSavedError(message) {
    savedError.textContent = message;
    savedError.hidden = message === '';
}

async function renderSaved() {
    try {
        const records = await getAllItems();
        savedDrinks = records.map(fromSavedRecord);
        renderDrinks(savedDrinks, savedList, ['delete']);
        savedStatus.textContent = records.length
            ? `Збережено рецептів: ${records.length}`
            : 'Поки що немає збережених рецептів. Натисніть «♡ Зберегти рецепт» на картці коктейлю.';
        showSavedError('');
    } catch (error) {
        console.error('IndexedDB недоступна:', error);
        showSavedError('Збереження рецептів недоступне в цьому браузері (можливо, увімкнено приватний режим).');
    }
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
        await renderSaved();
    } catch (error) {
        console.error('Не вдалося зберегти рецепт:', error);
        showSavedError('Не вдалося зберегти рецепт. Спробуйте ще раз.');
    }
}

savedList.addEventListener('click', async event => {
    const link = event.target.closest('.details-link');
    const deleteBtn = event.target.closest('.delete-btn');
    if (link) {
        const drink = savedDrinks.find(d => d.id === link.dataset.id);
        if (drink) showDetails(drink);
    }
    if (deleteBtn) {
        const drink = savedDrinks.find(d => d.id === deleteBtn.dataset.id);
        if (!drink) return;
        try {
            await deleteItem(drink.apiId);
            await renderSaved();
        } catch (error) {
            console.error('Не вдалося видалити рецепт:', error);
            showSavedError('Не вдалося видалити рецепт.');
        }
    }
});

async function initSaved() {
    try {
        await openDB();
        await migrateFromLocalStorage();
    } catch (error) {
        console.error('Помилка відкриття IndexedDB:', error);
    }
    await renderSaved();
}

loadCocktails(DEFAULT_QUERY);
initSaved();