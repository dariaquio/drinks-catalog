console.log('app.js підключено');

const TYPE_LABELS = {
    hot: 'Гарячий напій',
    cold: 'Холодний напій',
    alco: 'Коктейль',
    'non-alco': 'Безалкогольний коктейль',
};

const drinks = [
    { id: 1, slug: 'coffee', name: 'Кава', type: 'hot', alcohol: false, timeMinutes: 5, difficulty: 'Легко',
      image: 'assets/img/coffee.jpeg', alt: 'Чашка свіжозвареної чорної кави',
      description: 'Класична ароматна кава середнього обсмаження для бадьорого початку дня.' },
    { id: 2, slug: 'tea', name: 'Чай', type: 'hot', alcohol: false, timeMinutes: 3, difficulty: 'Легко',
      image: 'assets/img/tea.jpeg', alt: 'Прозора чашка гарячого чорного чаю',
      description: 'Традиційний зігріваючий напій із добірного чайного листя.' },
    { id: 3, slug: 'mors', name: 'Ягідний морс', type: 'cold', alcohol: false, timeMinutes: 15, difficulty: 'Середньо',
      image: 'assets/img/mors.jpeg', alt: 'Глечик та склянка ягідного морсу насиченого червоного кольору',
      description: 'Освіжаючий напій із натуральних лісових ягід з легкою кислинкою.' },
    { id: 4, slug: 'fresh', name: 'Апельсиновий фреш', type: 'cold', alcohol: false, timeMinutes: 5, difficulty: 'Легко',
      image: 'assets/img/fresh.jpeg', alt: 'Склянка свіжовичавленого соку зі шматочками апельсина',
      description: '100% натуральний сік прямого віджиму, багатий на вітамін C.' },
    { id: 5, slug: 'aperol', name: 'Апероль Шприц', type: 'alco', alcohol: true, timeMinutes: 5, difficulty: 'Легко',
      image: 'assets/img/aperol.jpeg', alt: 'Келих коктейлю Апероль Шпритц з льодом і скибкою апельсина',
      description: 'Популярний італійський аперитив із легкою цитрусовою гірчинкою.' },
    { id: 6, slug: 'mojito', name: 'Мохіто', type: 'alco', alcohol: true, timeMinutes: 7, difficulty: 'Середньо',
      image: 'assets/img/mojito.jpeg', alt: "Склянка коктейлю мохіто з листочками м'яти та шматочками лайма",
      description: "Освіжаючий напій із ідеальним балансом солодкуватості, цитрусу та свіжої м'яти." },
    { id: 7, slug: 'mojito-virgin', name: 'Мохіто б/а', type: 'non-alco', alcohol: false, timeMinutes: 7, difficulty: 'Середньо',
      image: 'assets/img/mojito-virgin.jpeg', alt: "Висока склянка безалкогольного мохіто з лаймом, м'ятою та льодом",
      description: "Охолоджуючий мікс соку свіжого лайма, тростинного цукру, м'яти та содової." },
    { id: 8, slug: 'pina-colada', name: 'Піна Колада б/а', type: 'non-alco', alcohol: false, timeMinutes: 5, difficulty: 'Середньо',
      image: 'assets/img/pina-colada.jpeg', alt: 'Коктейль Піна Колада у високому келиху з ананасом',
      description: 'Ніжний тропічний напій з вираженим кокосово-ананасовим кремовим смаком.' },
];

const isQuick = time => time <= 5;

function printNonAlcoholic(list) {
    let count = 0;
    for (const drink of list) {
        if (drink.alcohol === false) {
            count++;
            console.log(`${count}. ${drink.name} — ${drink.timeMinutes} хв`);
        }
    }
    return count;
}

const listContainer = document.querySelector('#drinks-list');
const drinksCount = document.querySelector('#drinks-count');

const staticExample = document.querySelector('.card--example');
if (staticExample) {
    staticExample.remove();
    console.log('Статичну картку-приклад видалено з DOM');
}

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

    if (!drink.alcohol) {
        card.classList.add('non-alcoholic');
    }

    const img = document.createElement('img');
    img.src = drink.image;
    img.setAttribute('alt', drink.alt);      
    img.loading = 'lazy';

    const badgeWrap = createEl('p', 'card__badge');
    badgeWrap.append(createEl('span', `badge badge--${drink.type}`, TYPE_LABELS[drink.type]));

    const title = createEl('h3', '', drink.name);

    const meta = createEl('p', 'card__meta');
    meta.append(
        createMetaItem('⏱', 'Час приготування:', `${drink.timeMinutes} хв`),
        createMetaItem('📶', 'Складність:', drink.difficulty)
    );

    const desc = createEl('p', 'card__desc', drink.description);

    const link = createEl('a', '', 'Детальніше');
    link.href = `#details-${drink.slug}`;

    card.append(img, badgeWrap, title, meta, desc, link);
    return card;
}

function renderDrinks(list) {
    listContainer.innerHTML = '';        
    for (const drink of list) {
        listContainer.append(createDrinkCard(drink));
    }
    updateCount(list);
}

function updateCount(list) {
    let nonAlcoholic = 0;
    list.forEach(drink => {
        if (!drink.alcohol) nonAlcoholic++;
    });
    drinksCount.textContent = `Безалкогольних рецептів: ${nonAlcoholic} з ${list.length}`;
}

renderDrinks(drinks);

console.log(`Відрендерено карток: ${listContainer.children.length}`);
console.log('Безалкогольні рецепти:');
printNonAlcoholic(drinks);
