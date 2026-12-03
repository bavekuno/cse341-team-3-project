import { Router } from 'express';
import { getAllTripsApi, getTripByIdApi, getTripSchedulesApi } from '../controllers/trips.js';

const router = Router();

/**
 * @swagger
 * /api/trips:
 *   get:
 *     summary: Get a paginated list of trips with optional filters
 *     tags: [Trips]
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: 1-based page number (default 1)
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *         description: Page size (default 10, max 50)
 *       - in: query
 *         name: region
 *         required: false
 *         schema:
 *           type: string
 *       - in: query
 *         name: season
 *         required: false
 *         schema:
 *           type: string
 *       - in: query
 *         name: q
 *         required: false
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Keyword search in trip name and description (case-insensitive, literal)
 *     responses:
 *       200:
 *         description: Paginated trips with filter metadata
 *       400:
 *         description: Invalid query parameter
 *       500:
 *         description: Failed to retrieve trips
 */
router.get('/trips', getAllTripsApi);

/**
 * @swagger
 * /api/trips/{id}:
 *   get:
 *     summary: Get a trip by ID
 *     tags: [Trips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: A trip
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to retrieve trip
 */
router.get('/trips/:id', getTripByIdApi);

/**
 * @swagger
 * /api/trips/{id}/schedules:
 *   get:
 *     summary: Get schedules for a trip
 *     tags: [Trips]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: month
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *     responses:
 *       200:
 *         description: A list of schedules
 *       400:
 *         description: Invalid month parameter
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to retrieve schedules
 */
router.get('/trips/:id/schedules', getTripSchedulesApi);

export default router;
