import tripsEjsRouter from './ejs-routes.js';
import apiRouter from './api-routes.js';
import authRouter from './auth.js';
import { trainsApi, trainsPage } from './trains.js';
import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';
import { requirePageRole } from '../middleware/auth.js';

const router = Router();

router.use(authRouter);

router.get('/', homePage);
router.get('/about', aboutPage);
router.get('/trains', trainsPage);
router.get('/api/trains', trainsApi);
router.use('/api', apiRouter);

router.get('/admin', requirePageRole('admin'), (req, res) => (
    res.render('admin/dashboard', { title: 'Admin Dashboard' })
));

router.get('/403', (req, res) => (
    res.status(403).render('errors/403', { title: 'Forbidden' })
));

router.use('/trips', tripsEjsRouter);
router.get('/500', testErrorPage);

export default router;
