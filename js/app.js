console.log("Каталог рецептів напоїв.");

const drinks = [
    { id: 1, name: 'Кава',              type: 'hot',      alcohol: false, timeMinutes: 5,  difficulty: 'Легко' },
    { id: 2, name: 'Чай',               type: 'hot',      alcohol: false, timeMinutes: 3,  difficulty: 'Легко' },
    { id: 3, name: 'Ягідний морс',      type: 'cold',     alcohol: false, timeMinutes: 15, difficulty: 'Середньо' },
    { id: 4, name: 'Апельсиновий фреш', type: 'cold',     alcohol: false, timeMinutes: 5,  difficulty: 'Легко' },
    { id: 5, name: 'Апероль Шприц',     type: 'alco',     alcohol: true,  timeMinutes: 5,  difficulty: 'Легко' },
    { id: 6, name: 'Мохіто',            type: 'alco',     alcohol: true,  timeMinutes: 7,  difficulty: 'Середньо' },
    { id: 7, name: 'Мохіто б/а',        type: 'non-alco', alcohol: false, timeMinutes: 7,  difficulty: 'Середньо' },
    { id: 8, name: 'Піна Колада б/а',   type: 'non-alco', alcohol: false, timeMinutes: 5,  difficulty: 'Середньо' },
];

console.log(`Усього рецептів у каталозі: ${drinks.length}`);
console.log('typeof drinks[0].alcohol =', typeof drinks[0].alcohol);

const isQuick = time => time <= 5;

const alcoholLabel = drink => drink.alcohol ? 'алкогольний' : 'безалкогольний';

function printNonAlcoholic(list) {
    console.log('Безалкогольні рецепти');
    let count = 0; 
    for (const drink of list) {
        if (drink.alcohol === false) {
            count++;
            console.log(`${count}. ${drink.name} — ${drink.timeMinutes} хв`);
        }
    }
    return count;
}

function analyzeDrinks(list) {
    console.log('Класифікація рецептів');
    let totalTime = 0;
    for (let i = 0; i < list.length; i++) {
        const drink = list[i];
        totalTime += drink.timeMinutes;

        let speed;
        if (isQuick(drink.timeMinutes)) {
            speed = 'швидкий';
        } else if (drink.timeMinutes <= 10) {
            speed = 'середній за часом';
        } else {
            speed = 'довгий';
        }

        if (drink.alcohol) {
            console.log(`🍸 ${drink.name}: містить алкоголь (18+), ${speed}`);
        } else {
            console.log(`🥤 ${drink.name}: ${alcoholLabel(drink)}, ${speed}`);
        }
    }
    const average = totalTime / list.length;
    console.log(`Середній час приготування: ${average.toFixed(1)} хв`);
    return average;
}

const nonAlcoholicCount = printNonAlcoholic(drinks);
console.log(`Безалкогольних рецептів: ${nonAlcoholicCount} з ${drinks.length}`);

analyzeDrinks(drinks);

console.log('Швидкі рецепти (до 5 хв)');
drinks.forEach(drink => {
    console.log(`${drink.name}: isQuick(${drink.timeMinutes}) =`, isQuick(drink.timeMinutes));
});
