import { Router } from 'express';
import { getAllTripsApi, getTripByIdApi, getTripSchedulesApi } from '../controllers/trips.js';

const router = Router();

/**
 * @swagger
 * /api/trips:
 *   get:
 *     summary: Get all trips
 *     tags: [Trips]
 *     responses:
 *       200:
 *         description: A paginated list of trips
 *       400:
 *         description: Invalid query parameters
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
