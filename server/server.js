const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..');        
const DATA_FILE = path.join(__dirname, 'data', 'cocktails.json');

const cocktails = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.md': 'text/plain; charset=utf-8',
};

function sendJson(res, statusCode, data) {
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
    });
    res.end(JSON.stringify(data));
}

function handleSearch(res, searchParams) {
    const query = (searchParams.get('search') || '').trim().toLowerCase();
    const found = cocktails.filter(drink => drink.strDrink.toLowerCase().includes(query));
    sendJson(res, 200, { drinks: found.length > 0 ? found : null });
}

function handleGetById(res, id) {
    const drink = cocktails.find(item => item.idDrink === id);
    if (!drink) {
        sendJson(res, 404, { error: `Рецепт з id ${id} не знайдено` });
        return;
    }
    sendJson(res, 200, { drinks: [drink] });
}

function serveStatic(res, pathname) {
    const relativePath = pathname === '/' ? '/index.html' : pathname;
    const filePath = path.normalize(path.join(PUBLIC_DIR, relativePath));

    const isHidden = relativePath.split('/').some(part => part.startsWith('.'));
    if (!filePath.startsWith(PUBLIC_DIR + path.sep) || filePath.startsWith(__dirname) || isHidden) {
        sendJson(res, 403, { error: 'Доступ заборонено' });
        return;
    }

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('404: файл не знайдено');
            return;
        }
        const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
        res.end(content);
    });
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    let pathname;
    try {
        pathname = decodeURIComponent(url.pathname);
    } catch {
        sendJson(res, 400, { error: 'Некоректна адреса запиту' });
        return;
    }
    console.log(`${new Date().toLocaleTimeString('uk-UA')}  ${req.method} ${req.url}`);

    if (req.method !== 'GET') {
        sendJson(res, 405, { error: 'Дозволено лише GET-запити' });
        return;
    }

    if (pathname === '/api/cocktails') {
        handleSearch(res, url.searchParams);
        return;
    }
    const match = pathname.match(/^\/api\/cocktails\/([^/]+)$/);
    if (match) {
        handleGetById(res, match[1]);
        return;
    }
    if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: `Ендпоінт ${pathname} не існує` });
        return;
    }

    serveStatic(res, pathname);
});

server.listen(PORT, () => {
    console.log(`Сервер запущено: http://localhost:${PORT}`);
    console.log(`API:  http://localhost:${PORT}/api/cocktails?search=mojito`);
});