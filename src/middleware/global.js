const setLocalVariables = (req, res, next) => {
    res.locals.NODE_ENV = process.env.NODE_ENV?.toLowerCase() || 'production';
    res.locals.query = req.query;
    res.locals.currentUser = req.session?.user || null;

    next();
};

export default setLocalVariables;
