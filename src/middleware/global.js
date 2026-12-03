const setLocalVariables = (req, res, next) => {
    res.locals.NODE_ENV = process.env.NODE_ENV?.toLowerCase() || 'production';
    res.locals.query = req.query;
    const sessionUser = req.session?.user || null;
    req.user = sessionUser;
    res.locals.user = sessionUser;
    res.locals.currentUser = sessionUser;

    next();
};

export default setLocalVariables;
