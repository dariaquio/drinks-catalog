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
    card.dataset.time = drink.timeMinutes;
    card.dataset.type = drink.type;
    card.dataset.id = drink.id;
    if (!drink.alcohol) card.classList.add('non-alcoholic');
    if (isQuick(drink.timeMinutes)) card.classList.add('quick');

    const img = document.createElement('img');
    img.src = drink.image;
    img.alt = drink.alt;
    img.loading = 'lazy';

    const badgeWrap = createEl('p', 'card__badge');
    badgeWrap.append(createEl('span', `badge badge--${drink.type}`, TYPE_LABELS[drink.type]));

    const meta = createEl('p', 'card__meta');
    meta.append(
        createMetaItem('⏱', 'Час приготування:', `${drink.timeMinutes} хв`),
        createMetaItem('📶', 'Складність:', drink.difficulty)
    );

    const link = createEl('a', 'details-link', 'Детальніше');
    link.href = '#recipe-details';
    link.dataset.id = drink.id;

    card.append(img, badgeWrap, createEl('h3', '', drink.name), meta,
        createEl('p', 'card__desc', drink.description), link);
    return card;
}

function renderDrinks(list) {
    listContainer.innerHTML = '';
    if (list.length === 0) {
        listContainer.append(createEl('p', 'empty-message', 'За обраним фільтром рецептів не знайдено.'));
    }
    for (const drink of list) {
        listContainer.append(createDrinkCard(drink));
    }
    updateCount(list);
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
            <p class="card__meta">⏱ ${drink.timeMinutes} хв · ${TYPE_LABELS[drink.type]}</p>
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

renderDrinks(drinks);
console.log(`Відрендерено карток: ${listContainer.children.length}`);
