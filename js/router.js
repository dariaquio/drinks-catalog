function compileRoute(pattern) {
    const paramNames = [];
    const regexSource = pattern
        .split('/')
        .map(part => {
            if (part.startsWith(':')) {
                paramNames.push(part.slice(1));
                return '([^/]+)';
            }
            return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        })
        .join('/');
    return { regex: new RegExp(`^${regexSource}$`), paramNames };
}

function getCurrentLocation() {
    const hash = location.hash.slice(1) || '/';        
    const [path, queryString = ''] = hash.split('?');
    return { path: path || '/', query: new URLSearchParams(queryString) };
}

function matchRoute(path, routes) {
    for (const route of routes) {
        const { regex, paramNames } = compileRoute(route.path);
        const match = path.match(regex);
        if (match) {
            const params = {};
            paramNames.forEach((name, i) => {
                params[name] = decodeURIComponent(match[i + 1]);
            });
            return { route, params };
        }
    }
    return null;
}

function navigate(path) {
    const target = `#${path}`;
    if (location.hash === target) {
        router();                    
    } else {
        location.hash = target;
    }
}

let currentCleanup = null;          

async function router() {
    const { path, query } = getCurrentLocation();
    const container = document.querySelector('#app');

    if (typeof currentCleanup === 'function') currentCleanup();
    currentCleanup = null;

    container.innerHTML = '';
    const matched = matchRoute(path, routes);

    if (!matched) {
        document.body.dataset.route = 'not-found';
        renderNotFoundView(container, path);
    } else {
        document.body.dataset.route = matched.route.name;
        document.title = `${matched.route.title} — Каталог рецептів напоїв`;
        currentCleanup = await matched.route.view(container, matched.params, query) || null;
    }

    highlightNav(path, query);
    console.log(`Маршрут: ${path}`, matched ? matched.params : '(не знайдено)');
}

function highlightNav(path, query) {
    const current = `#${path}${query.toString() ? '?' + query.toString() : ''}`;
    document.querySelectorAll('.main-nav a').forEach(link => {
        if (link.getAttribute('href') === current) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

document.addEventListener('click', event => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    event.preventDefault();
    navigate(link.getAttribute('href').slice(1));  
});

window.addEventListener('hashchange', router);