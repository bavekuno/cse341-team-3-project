import bcrypt from 'bcrypt';
import User from './schemas/users.js';
import Role from './schemas/roles.js';

const saltRounds = 12;

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const sanitizeUser = (userDoc) => {
    const user = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
    delete user.passwordHash;
    return user;
};

const createUser = async (userData) => {
    const { displayName, username, email, password } = userData;

    if (!displayName || typeof displayName !== 'string' || displayName.trim().length < 2 || displayName.trim().length > 80) {
        const err = new Error('Invalid input');
        err.code = 'invalid_input';
        throw err;
    }
    if (!username || typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,30}$/.test(username.trim())) {
        const err = new Error('Invalid input');
        err.code = 'invalid_input';
        throw err;
    }
    if (!email || typeof email !== 'string' || !isValidEmail(email.trim()) || email.trim().length > 254) {
        const err = new Error('Invalid input');
        err.code = 'invalid_input';
        throw err;
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
        const err = new Error('Invalid input');
        err.code = 'invalid_input';
        throw err;
    }

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    const customerRole = await Role.findOne({ name: 'customer' });
    if (!customerRole) {
        const err = new Error('Role not configured');
        err.code = 'server_error';
        throw err;
    }

    const passwordHash = await bcrypt.hash(password, saltRounds);

    try {
        const created = await User.create({
            displayName: displayName.trim(),
            username: normalizedUsername,
            email: normalizedEmail,
            passwordHash,
            role: customerRole._id,
        });
        const safe = sanitizeUser(created);
        safe.role = 'customer';
        return safe;
    } catch (error) {
        if (error.code === 11000) {
            const err = new Error('Conflict');
            err.code = 'conflict';
            throw err;
        }
        throw error;
    }
};

const findUserByEmail = async (email) => {
    if (!email || typeof email !== 'string') {
        return null;
    }
    return User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash').populate('role');
};

const findUserByUsername = async (username) => {
    if (!username || typeof username !== 'string') {
        return null;
    }
    return User.findOne({ username: username.trim().toLowerCase() }).select('+passwordHash').populate('role');
};

const verifyPassword = async (plainPassword, userDoc) => {
    if (!userDoc || !userDoc.passwordHash) {
        return false;
    }
    return bcrypt.compare(plainPassword, userDoc.passwordHash);
};

export { createUser, findUserByEmail, findUserByUsername, verifyPassword, sanitizeUser };
