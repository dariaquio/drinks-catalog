const DrinkCard = {
    name: 'DrinkCard',
    props: {
        id: { type: [Number, String], required: true },
        name: { type: String, required: true },
        type: { type: String, required: true },
        timeMinutes: { type: Number, default: null },
        alcohol: { type: Boolean, default: false },
        difficulty: { type: String, default: '' },
        image: { type: String, default: '' },
        alt: { type: String, default: '' },
        description: { type: String, default: '' },
        typeLabel: { type: String, default: '' },
    },
    emits: ['details'],
    template: `
        <article class="card"
                 :class="{ 'non-alcoholic': !alcohol, quick: timeMinutes && timeMinutes <= 5 }"
                 :data-id="id" :data-type="type" :data-time="timeMinutes">
            <img :src="image" :alt="alt" loading="lazy">
            <p class="card__badge"><span class="badge" :class="'badge--' + type">{{ typeLabel }}</span></p>
            <h3>{{ name }}</h3>
            <p class="card__meta">
                <span v-if="timeMinutes" class="meta-item">
                    <span class="meta-icon" aria-hidden="true">⏱</span>
                    <span class="visually-hidden">Час приготування:</span> {{ timeMinutes }} хв
                </span>
                <span class="meta-item">
                    <span class="meta-icon" aria-hidden="true">📶</span>
                    <span class="visually-hidden">Складність:</span> {{ difficulty }}
                </span>
            </p>
            <p class="card__desc">{{ description }}</p>
            <button type="button" class="details-link" @click="$emit('details', id)">Детальніше</button>
        </article>`,
};

const DrinkList = {
    name: 'DrinkList',
    components: { DrinkCard },
    props: {
        drinks: { type: Array, required: true },
        onlyNonAlcoholic: { type: Boolean, default: false },
    },
    emits: ['details'],
    computed: {
        visibleDrinks() {
            return this.onlyNonAlcoholic
                ? this.drinks.filter(drink => !drink.alcohol)
                : this.drinks;
        },
    },
    methods: {
        typeLabel(type) {
            return TYPE_LABELS[type];
        },
    },
    template: `
        <div class="cards" id="drinks-list">
            <drink-card
                v-for="drink in visibleDrinks"
                :key="drink.id"
                :id="drink.id"
                :name="drink.name"
                :type="drink.type"
                :time-minutes="drink.timeMinutes"
                :alcohol="drink.alcohol"
                :difficulty="drink.difficulty"
                :image="drink.image"
                :alt="drink.alt"
                :description="drink.description"
                :type-label="typeLabel(drink.type)"
                @details="id => $emit('details', id)">
            </drink-card>
            <p v-if="visibleDrinks.length === 0" class="empty-message">
                За обраним фільтром рецептів не знайдено.
            </p>
        </div>`,
};

const CATALOG_TEMPLATE = `
        <section id="filters">
          <h2>Фільтр</h2>
          <form class="filter-form" @submit.prevent>
            <label for="filter-type">Тип напою:</label>
            <select id="filter-type" v-model="typeFilter">
              <option value="all">Всі</option>
              <option value="hot">Гарячі</option>
              <option value="cold">Холодні</option>
              <option value="alco">Коктейлі (алкогольні)</option>
              <option value="non-alco">Безалкогольні коктейлі</option>
            </select>
            <div class="checkbox-field">
              <input type="checkbox" id="only-non-alco" v-model="onlyNonAlcoholic">
              <label for="only-non-alco">Лише безалкогольні</label>
            </div>
          </form>
        </section>

        <section id="recipes">
          <h2>Рецепти напоїв</h2>
          <p id="drinks-count" class="drinks-count">
            Показано рецептів: {{ visibleCount }}. Безалкогольних у каталозі: {{ nonAlcoholicCount }}
          </p>
          <drink-list
            :drinks="drinksByType"
            :only-non-alcoholic="onlyNonAlcoholic"
            @details="openDetails">
          </drink-list>
        </section>
`;

function createCatalogApp(initialList, onDetails, initialType = 'all') {
    return Vue.createApp({
        components: { DrinkList },
        template: CATALOG_TEMPLATE,
        data() {
            return {
                drinks: initialList,
                typeFilter: initialType,
                onlyNonAlcoholic: false,
            };
        },
        computed: {
            drinksByType() {
                if (this.typeFilter === 'all') return this.drinks;
                return this.drinks.filter(drink => drink.type === this.typeFilter);
            },
            visibleCount() {
                return this.drinksByType.filter(d => !this.onlyNonAlcoholic || !d.alcohol).length;
            },
            nonAlcoholicCount() {
                return this.drinks.filter(drink => !drink.alcohol).length;
            },
        },
        methods: {
            addDrink(drink) {
                this.drinks.push(drink);
            },
            setTypeFilter(type) {
                this.typeFilter = type;
                this.onlyNonAlcoholic = false;
            },
            openDetails(id) {
                const drink = this.drinks.find(d => d.id === id);
                if (drink) onDetails(drink);
            },
        },
    });
}