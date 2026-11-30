import { Router } from 'express';
import {
    renderRegisterPage,
    renderLoginPage,
    apiRegister,
    pageRegister,
    apiLogin,
    pageLogin,
    apiMe,
    apiLogout,
    pageLogout,
} from '../controllers/auth.js';

const router = Router();

router.get('/register', renderRegisterPage);
router.post('/register', pageRegister);
router.post('/api/auth/register', apiRegister);

router.get('/login', renderLoginPage);
router.post('/login', pageLogin);
router.post('/api/auth/login', apiLogin);

router.get('/api/auth/me', apiMe);
router.post('/api/auth/logout', apiLogout);
router.post('/logout', pageLogout);

export default router;
