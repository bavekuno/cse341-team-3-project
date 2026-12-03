import {
    createUser,
    findUserByEmail,
    findUserByUsername,
    verifyPassword,
} from '../models/users.js';

const isSafeReturnTo = (value) => {
    if (!value || typeof value !== 'string') {
        return null;
    }
    if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
        return null;
    }
    return value;
};

const renderRegisterPage = (req, res) => {
    return res.render('auth/register', {
        title: 'Register',
        error: null,
        form: {},
    });
};

const renderLoginPage = (req, res) => {
    const returnTo = isSafeReturnTo(req.query.returnTo) || null;
    const registered = req.query.registered === '1';
    return res.render('auth/login', {
        title: 'Login',
        error: null,
        form: {},
        returnTo,
        registered,
    });
};

const apiRegister = async (req, res, next) => {
    try {
        const { displayName, username, email, password } = req.body || {};
        const user = await createUser({ displayName, username, email, password });
        return res.status(201).json({ user });
    } catch (error) {
        if (error.code === 'invalid_input') {
            return res.status(400).json({
                error: { code: 'invalid_input', message: 'Invalid registration input.' },
            });
        }
        if (error.code === 'conflict') {
            return res.status(409).json({
                error: { code: 'conflict', message: 'Username or email already in use.' },
            });
        }
        return next(error);
    }
};

const pageRegister = async (req, res, next) => {
    try {
        const { displayName, username, email, password } = req.body || {};
        await createUser({ displayName, username, email, password });
        return res.redirect('/login?registered=1');
    } catch (error) {
        if (error.code === 'invalid_input') {
            return res.status(400).render('auth/register', {
                title: 'Register',
                error: 'Please provide valid registration details (password at least 8 characters).',
                form: { displayName, username, email },
            });
        }
        if (error.code === 'conflict') {
            return res.status(409).render('auth/register', {
                title: 'Register',
                error: 'Username or email already in use.',
                form: { displayName, username, email },
            });
        }
        return next(error);
    }
};

const buildSafeUserFromDoc = (userDoc) => {
    const roleName = userDoc.role && typeof userDoc.role === 'object' && userDoc.role.name
        ? userDoc.role.name
        : (userDoc.role || 'customer');
    return {
        id: userDoc._id.toString(),
        displayName: userDoc.displayName,
        username: userDoc.username,
        role: roleName,
    };
};

const apiLogin = async (req, res, next) => {
    try {
        const { usernameOrEmail, password } = req.body || {};
        if (!usernameOrEmail || !password) {
            return res.status(401).json({
                error: { code: 'invalid_credentials', message: 'Invalid username/email or password.' },
            });
        }
        const isEmail = String(usernameOrEmail).includes('@');
        const identifier = String(usernameOrEmail);
        const userDoc = isEmail
            ? await findUserByEmail(identifier)
            : await findUserByUsername(identifier);

        if (!userDoc) {
            return res.status(401).json({
                error: { code: 'invalid_credentials', message: 'Invalid username/email or password.' },
            });
        }
        const ok = await verifyPassword(password, userDoc);
        if (!ok) {
            return res.status(401).json({
                error: { code: 'invalid_credentials', message: 'Invalid username/email or password.' },
            });
        }
        const safeUser = buildSafeUserFromDoc(userDoc);
        req.session.regenerate((regenErr) => {
            if (regenErr) {
                next(regenErr);
                return;
            }
            req.session.user = safeUser;
            req.session.save((saveErr) => {
                if (saveErr) {
                    next(saveErr);
                    return;
                }
                return res.status(200).json({
                    user: {
                        id: safeUser.id,
                        displayName: safeUser.displayName,
                        username: safeUser.username,
                        role: safeUser.role,
                    },
                });
            });
        });
        return undefined;
    } catch (error) {
        return next(error);
    }
};

const pageLogin = async (req, res, next) => {
    try {
        const { usernameOrEmail, password, returnTo } = req.body || {};
        const safeReturnTo = isSafeReturnTo(returnTo);
        if (!usernameOrEmail || !password) {
            return res.status(401).render('auth/login', {
                title: 'Login',
                error: 'Invalid username/email or password.',
                form: { usernameOrEmail },
                returnTo: safeReturnTo,
                registered: false,
            });
        }
        const isEmail = String(usernameOrEmail).includes('@');
        const identifier = String(usernameOrEmail);
        const userDoc = isEmail
            ? await findUserByEmail(identifier)
            : await findUserByUsername(identifier);
        if (!userDoc) {
            return res.status(401).render('auth/login', {
                title: 'Login',
                error: 'Invalid username/email or password.',
                form: { usernameOrEmail },
                returnTo: safeReturnTo,
                registered: false,
            });
        }
        const ok = await verifyPassword(password, userDoc);
        if (!ok) {
            return res.status(401).render('auth/login', {
                title: 'Login',
                error: 'Invalid username/email or password.',
                form: { usernameOrEmail },
                returnTo: safeReturnTo,
                registered: false,
            });
        }
        const safeUser = buildSafeUserFromDoc(userDoc);
        req.session.regenerate((regenErr) => {
            if (regenErr) {
                next(regenErr);
                return;
            }
            req.session.user = safeUser;
            req.session.save((saveErr) => {
                if (saveErr) {
                    next(saveErr);
                    return;
                }
                return res.redirect(safeReturnTo || '/');
            });
        });
        return undefined;
    } catch (error) {
        return next(error);
    }
};

const apiMe = async (req, res) => {
    if (!req.session?.user) {
        return res.status(401).json({
            error: { code: 'unauthenticated', message: 'Authentication is required.' },
        });
    }
    return res.status(200).json({ user: req.session.user });
};

const apiLogout = (req, res, next) => {
    if (!req.session) {
        return res.status(401).json({
            error: { code: 'unauthenticated', message: 'Authentication is required.' },
        });
    }
    if (!req.session.user) {
        return res.status(401).json({
            error: { code: 'unauthenticated', message: 'Authentication is required.' },
        });
    }
    return req.session.destroy((err) => {
        if (err) {
            return next(err);
        }
        res.clearCookie('kizuna.sid');
        return res.status(204).end();
    });
};

const pageLogout = (req, res, next) => {
    if (!req.session) {
        return res.redirect('/');
    }
    return req.session.destroy((err) => {
        if (err) {
            return next(err);
        }
        res.clearCookie('kizuna.sid');
        return res.redirect('/');
    });
};

export {
    renderRegisterPage,
    renderLoginPage,
    apiRegister,
    pageRegister,
    apiLogin,
    pageLogin,
    apiMe,
    apiLogout,
    pageLogout,
};
