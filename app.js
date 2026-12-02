import express from 'express';
import Path from 'path';
import { fileURLToPath } from 'url';
import pkg from './package.json' with { type: 'json' };
import globalMiddleware from './src/middleware/global.js';
import routes from './src/routes/router.js';
import createSessionMiddleware from './src/middleware/session.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = Path.dirname(__filename);

const app = express();

app.use((req, res, next) => {
    res.locals.appVersion = pkg.version;
    next();
});

app.use(express.static(Path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', Path.join(__dirname, 'src/views'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(createSessionMiddleware());
app.use(globalMiddleware);
app.use('/', routes);

app.use((req, res, next) => {
    const err = new Error('Page Not Found');
    err.status = 404;
    next(err);
});

app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (req.originalUrl && req.originalUrl.startsWith('/api/')) {
        return res.status(status).json({
            error: {
                code: status === 404 ? 'not_found' : 'server_error',
                message: status === 404 ? 'Resource not found.' : 'An unexpected error occurred.',
            },
        });
    }
    const template = status === 404 ? '404' : '500';
    return res.status(status).render(`errors/${template}`, {
        title: status === 404 ? 'Page Not Found' : 'Server Error',
        error: status === 404 ? 'Page Not Found' : 'An unexpected error occurred.',
        stack: process.env.NODE_ENV?.toLowerCase() === 'development' ? err.stack : null,
    });
});

export default app;
