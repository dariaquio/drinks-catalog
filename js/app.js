console.log('app.js підключено');

const drinks = [...initialDrinks];

const isQuick = time => time <= 5;


const listContainer = document.querySelector('#drinks-list');
const drinksCount = document.querySelector('#drinks-count');
const detailsContent = document.querySelector('#details-content');

document.querySelector('.card--example')?.remove();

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

function createDrinkCard(drink) {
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

    card.append(img, badgeWrap, createEl('h3', '', drink.name), meta,
        createEl('p', 'card__desc', drink.description), link);
    return card;
}

function renderDrinks(list, container = listContainer) {
    container.innerHTML = '';
    if (list.length === 0) {
        container.append(createEl('p', 'empty-message', 'За обраним фільтром рецептів не знайдено.'));
    }
    for (const drink of list) {
        container.append(createDrinkCard(drink));
    }
    if (container === listContainer) updateCount(list);
}

function updateCount(list) {
    const nonAlcoholic = list.filter(drink => !drink.alcohol).length;
    drinksCount.textContent = `Показано рецептів: ${list.length}. Безалкогольних: ${nonAlcoholic}`;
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
            <h3>${drink.name}</h3>
            <p class="card__meta">${drink.timeMinutes ? `⏱ ${drink.timeMinutes} хв · ` : ''}${TYPE_LABELS[drink.type]}</p>
            ${ingredients}${steps}${instructions}
        </article>`;
}


const filterForm = document.querySelector('#filter-form');
const filterType = document.querySelector('#filter-type');
const onlyNonAlco = document.querySelector('#only-non-alco');

function getFilteredDrinks() {
    const type = filterType.value;
    return drinks.filter(drink => {
        if (onlyNonAlco.checked && drink.alcohol) return false;
        return type === 'all' || drink.type === type;
    });
}

function applyFilters() {
    renderDrinks(getFilteredDrinks());
}

onlyNonAlco.addEventListener('change', () => {
    console.log('Чекбокс «лише безалкогольні»:', onlyNonAlco.checked);
    applyFilters();
});

filterType.addEventListener('change', applyFilters);

filterForm.addEventListener('submit', event => {
    event.preventDefault();
    applyFilters();
});

document.querySelector('.main-nav').addEventListener('click', event => {
    const link = event.target.closest('a[data-filter]');
    if (!link) return;
    filterType.value = link.dataset.filter;
    onlyNonAlco.checked = false;
    applyFilters();
});

listContainer.addEventListener('click', event => {
    const link = event.target.closest('.details-link');
    if (!link) return;
    const drink = drinks.find(d => d.id === Number(link.dataset.id));
    if (drink) showDetails(drink);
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

    drinks.push(newDrink);
    console.log('Додано рецепт:', newDrink);

    applyFilters();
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
        renderDrinks(apiDrinks, apiList);         // та сама функція рендеру з ПЗ7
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
    if (!link) return;
    const drink = apiDrinks.find(d => String(d.id) === link.dataset.id);
    if (drink) showDetails(drink);
});

renderDrinks(drinks);
loadCocktails(DEFAULT_QUERY);
console.log(`Відрендерено карток: ${listContainer.children.length}`);
