import {
    createUser,
    findUserByUsername,
    findUserByEmail,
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

const apiRegister = async (req, res) => {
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
        console.error(error);
        return res.status(500).json({
            error: { code: 'server_error', message: 'An unexpected error occurred.' },
        });
    }
};

const pageRegister = async (req, res) => {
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
        console.error(error);
        return res.status(500).render('auth/register', {
            title: 'Register',
            error: 'An unexpected error occurred.',
            form: { displayName, username, email },
        });
    }
};

const setSessionUser = (req, userDoc) => {
    const roleName = userDoc.role && typeof userDoc.role === 'object' && userDoc.role.name
        ? userDoc.role.name
        : (typeof userDoc.role === 'string' ? userDoc.role : null);
    req.session.user = {
        id: userDoc._id ? userDoc._id.toString() : userDoc.id,
        displayName: userDoc.displayName || userDoc.name,
        username: userDoc.username,
        email: userDoc.email,
        role: roleName || 'customer',
    };
};

const apiLogin = async (req, res) => {
    try {
        const { usernameOrEmail, password } = req.body || {};
        if (!usernameOrEmail || !password) {
            return res.status(401).json({
                error: { code: 'invalid_credentials', message: 'Invalid username/email or password.' },
            });
        }
        const isEmail = usernameOrEmail.includes('@');
        const userDoc = isEmail
            ? await findUserByEmail(usernameOrEmail)
            : await findUserByUsername(usernameOrEmail);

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
        setSessionUser(req, userDoc);
        const roleName = userDoc.role && typeof userDoc.role === 'object' && userDoc.role.name
            ? userDoc.role.name
            : (userDoc.role || 'customer');
        return res.status(200).json({
            user: {
                id: userDoc._id.toString(),
                displayName: userDoc.displayName,
                username: userDoc.username,
                email: userDoc.email,
                role: roleName,
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            error: { code: 'server_error', message: 'An unexpected error occurred.' },
        });
    }
};

const pageLogin = async (req, res) => {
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
        const isEmail = usernameOrEmail.includes('@');
        const userDoc = isEmail
            ? await findUserByEmail(usernameOrEmail)
            : await findUserByUsername(usernameOrEmail);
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
        setSessionUser(req, userDoc);
        return res.redirect(safeReturnTo || '/');
    } catch (error) {
        console.error(error);
        return res.status(500).render('auth/login', {
            title: 'Login',
            error: 'An unexpected error occurred.',
            form: { usernameOrEmail: req.body?.usernameOrEmail },
            returnTo: isSafeReturnTo(req.body?.returnTo),
            registered: false,
        });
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

const apiLogout = (req, res) => {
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
    return req.session.destroy(() => {
        res.clearCookie('connect.sid');
        return res.status(204).send();
    });
};

const pageLogout = (req, res) => {
    if (!req.session) {
        return res.redirect('/');
    }
    return req.session.destroy(() => {
        res.clearCookie('connect.sid');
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
