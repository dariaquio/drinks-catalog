# Аудит безпеки — «Каталог рецептів напоїв» (ПЗ15, варіант 15)

## 1. XSS через innerHTML

### Усі місця використання `innerHTML` (пошук Cmd+Shift+F → `innerHTML`)

| Файл / функція | Що вставляється | Висновок |
|----------------|-----------------|----------|
| `js/app.js` → `showDetails()` (до виправлення) | `drink.name`, `ingredients`, `steps`, **`instructions`** — дані з форми користувача та з API | **ВРАЗЛИВО** — виправлено |
| `js/app.js` → `renderDrinks()` | `container.innerHTML = ''` | безпечно — лише очищення |
| `js/app.js` → `initApiSearch()` | `apiList.innerHTML = ''` | безпечно — лише очищення |
| `js/router.js` → `router()` | `container.innerHTML = ''` | безпечно — лише очищення |
| `js/animation.js` → `createGlassMarkup()` (через `insertAdjacentHTML`) | статична розмітка склянки, без жодних даних | безпечно |
| `js/components.js` (Vue) | інтерполяція `{{ }}` | безпечно — Vue автоматично екранує текст, `v-html` не використовується |

### Знайдена вразливість

Функція `showDetails()` будувала HTML-рядок шаблонним літералом і вставляла його через `innerHTML`:

```js
const instructions = drink.instructions
    ? `<h4>Спосіб приготування</h4><p>${drink.instructions.replace(/\n/g, '<br>')}</p>`
    : '';
container.innerHTML = `<article class="details-card"><h3>${drink.name}</h3> ... ${instructions}</article>`;
```

Поле `instructions` — найдовший вільний текст у застосунку (textarea «Спосіб приготування» у формі додавання рецепта, а також `strInstructions` з API). 

**Перевірка «до»:** додати рецепт із текстом у полі «Спосіб приготування»

```html
<img src=x onerror="alert('XSS')">
```

і натиснути «Детальніше» → з'являється вікно `alert('XSS')`, тобто код зловмисника виконується на сторінці (міг би, наприклад, прочитати localStorage чи підмінити вміст сторінки).

### Виправлення

```js
article.append(
    createEl('h4', '', 'Спосіб приготування'),
    createEl('p', 'details-instructions', drink.instructions)   
);
```

- усі дані рецепта вставляються лише через `textContent` / `document.createElement`;
- переноси рядків замість `<br>` показує CSS: `.details-instructions { white-space: pre-line; }`.

**Перевірка «після»:** той самий рядок відображається на екрані як звичайний текст `<img src=x onerror="alert('XSS')">`, alert не з'являється.

### Додатковий захист (defense in depth)

- `<meta http-equiv="Content-Security-Policy">` в `index.html`: скрипти лише з власного сайту та unpkg.com (Vue), заборонено inline-обробники (`onerror=`, `onclick=`), обмежено адреси `fetch` (`connect-src`) і зображень (`img-src`). `'unsafe-eval'` залишено свідомо — його потребує збірка Vue, що компілює шаблони в браузері; у робочому проєкті шаблони варто компілювати заздалегідь (Vite) і прибрати цей дозвіл.
- Сервер (`server/server.js`) додає заголовок `X-Content-Type-Options: nosniff`, не віддає приховані файли (`.git`, `.gitignore`) і файли за межами теки проєкту (захист від `../`), коректно обробляє некоректні URL (код 400 замість падіння сервера).

## 2. Дані в localStorage / IndexedDB

| Сховище | Ключ / store | Що зберігається | Чутливо? |
|---------|--------------|-----------------|----------|
| localStorage | `drinks-catalog:custom-drinks` | власні рецепти: назва, тип, час, текст інструкції | ні |
| localStorage | `drinks-catalog:migrated-to-idb` | прапорець `true` | ні |
| IndexedDB `drinks-catalog` | `cocktails` | публічні рецепти з API: id, назва, інгредієнти, інструкція, адреса фото | ні |

**Висновок:** паролів, токенів, email, імен чи інших персональних даних застосунок не зберігає. Сховище `cocktails` містить лише публічні рецепти, тому не є чутливим. Варто пам'ятати, що localStorage та IndexedDB доступні будь-якому скрипту на сторінці — саме тому XSS небезпечний: через нього можна було б прочитати ці дані. Чутливу інформацію в клієнтських сховищах зберігати не можна.

## 3. Секрети в коді

Пошук у проєкті за `key`, `token`, `password`, `secret` — реальних ключів немає. Єдиний «ключ» — публічний тестовий ключ `1` у URL TheCocktailDB, який офіційно відкритий для навчального використання.

## 4. HTTPS

- Локально застосунок працює через `http://localhost:3000` — це допустимо, бо трафік не виходить за межі комп'ютера.
- Для фінальної здачі обрано **GitHub Pages** — сайт `https://dariaquio.github.io/drinks-catalog/` автоматично отримує HTTPS. Там немає Node.js-сервера, тому клієнт автоматично перемикається на TheCocktailDB теж через `https://` (див. `USE_LOCAL_API` у `js/app.js`) — так немає змішаного вмісту (mixed content), і браузер не блокує запити.
- HTTPS шифрує трафік між браузером і сервером: ніхто в публічній Wi-Fi мережі не може підглянути чи підмінити сторінку або відповіді API (наприклад, вставити шкідливий скрипт).
