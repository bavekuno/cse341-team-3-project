const unauthenticatedBody = {
    error: {
        code: 'unauthenticated',
        message: 'Authentication is required.'
    }
};

const forbiddenBody = {
    error: {
        code: 'forbidden',
        message: 'You do not have permission to access this resource.'
    }
};

const isAuthenticated = (req) => Boolean(req.session?.user?.id);

const safeRequestPath = (req) => {
    const path = req.originalUrl || '/';

    if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) {
        return '/';
    }

    return path;
};

const requireApiLogin = () => (req, res, next) => {
    if (!isAuthenticated(req)) {
        return res.status(401).json(unauthenticatedBody);
    }

    return next();
};

const requirePageLogin = () => (req, res, next) => {
    if (!isAuthenticated(req)) {
        const returnTo = encodeURIComponent(safeRequestPath(req));
        return res.redirect(`/login?returnTo=${returnTo}`);
    }

    return next();
};

const requireApiRole = (role) => (req, res, next) => {
    if (!isAuthenticated(req)) {
        return res.status(401).json(unauthenticatedBody);
    }

    if (req.session.user.role !== role) {
        return res.status(403).json(forbiddenBody);
    }

    return next();
};

const requirePageRole = (role) => (req, res, next) => {
    if (!isAuthenticated(req)) {
        const returnTo = encodeURIComponent(safeRequestPath(req));
        return res.redirect(`/login?returnTo=${returnTo}`);
    }

    if (req.session.user.role !== role) {
        return res.redirect('/403');
    }

    return next();
};

export {
    requireApiLogin,
    requireApiRole,
    requirePageLogin,
    requirePageRole
};