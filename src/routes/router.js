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
/**
 * @swagger
 * /api/trains:
 *   get:
 *     summary: Get a paginated, searchable, sortable list of trains
 *     tags: [Trains]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: 1-based page number (default 1)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *         description: Page size (default 10, max 50)
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Keyword search (case-insensitive) against name, operator, type, description
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, type, maxSpeedKmh, capacity]
 *         description: Field to sort by (default name)
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort direction (default asc)
 *     responses:
 *       200:
 *         description: Paginated trains with pagination and query metadata
 *       400:
 *         description: Invalid query parameters
 *       500:
 *         description: Failed to retrieve trains
 */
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
