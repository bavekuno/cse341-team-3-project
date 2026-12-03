import session from 'express-session';

const createSessionMiddleware = () => {
    const sessionSecret = process.env.SESSION_SECRET;

    if (!sessionSecret) {
        throw new Error('SESSION_SECRET is required.');
    }

    return session({
        name: 'kizuna.sid',
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        rolling: true,
        cookie: {
            maxAge: 60 * 60 * 1000,
            httpOnly: true,
            sameSite: 'lax',
        },
    });
};

export default createSessionMiddleware;
