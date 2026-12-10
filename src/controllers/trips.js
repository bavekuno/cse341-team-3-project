import {
    getAllTrips,
    getTripById,
    getTripFilterOptions,
    queryTripsPaginated,
} from '../models/trips.js';

import { getDb } from '../db/connect.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const parsePositiveInt = (value, defaultValue, maxValue) => {
    if (value === undefined || value === null || value === '') {
        return defaultValue;
    }
    if (typeof value !== 'string' && typeof value !== 'number') {
        return null;
    }
    const raw = typeof value === 'number' ? String(value) : value;
    if (!/^[0-9]+$/.test(raw)) {
        return null;
    }
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 1) {
        return null;
    }
    if (maxValue !== undefined && n > maxValue) {
        return null;
    }
    return n;
};

export const listTripsPage = async (req, res, next) => {
    try {
        return res.render('trips/list', {
            title: 'Scenic Train Trips',
        });
    } catch (error) {
        return next(error);
    }
};

export const tripDetailsPage = async (req, res, next) => {
    try {
        const { tripId } = req.params;

        const details = await getTripById(tripId);

        if (!details) {
            return res.status(404).render('errors/404', {
                title: 'Page Not Found',
                error: 'Trip not found',
                stack: process.env.NODE_ENV?.toLowerCase() === 'development' ? new Error().stack : null,
            });
        }

        if (Array.isArray(details.operatingMonths)) {
            details.operatingMonths = [...details.operatingMonths].sort((a, b) => a - b);
        }

        return res.render('trips/details', {
            title: 'Trip Details',
            details,
        });
    } catch (error) {
        return next(error);
    }
};

export const getAllTripsApi = async (req, res) => {
    try {
        const pageParsed = parsePositiveInt(req.query.page, DEFAULT_PAGE, undefined);
        if (pageParsed === null) {
            return res.status(400).json({ error: 'Invalid page parameter. Use a positive integer.' });
        }
        const limitParsed = parsePositiveInt(req.query.limit, DEFAULT_LIMIT, MAX_LIMIT);
        if (limitParsed === null) {
            return res.status(400).json({ error: 'Invalid limit parameter. Use a positive integer up to 50.' });
        }

        const filterOptions = await getTripFilterOptions();

        const regionRaw = req.query.region;
        let region;
        if (regionRaw !== undefined && regionRaw !== null && regionRaw !== '') {
            if (typeof regionRaw !== 'string' || regionRaw.trim() === '') {
                return res.status(400).json({ error: 'Invalid region parameter.' });
            }
            region = regionRaw.trim();
            if (!filterOptions.regions.includes(region)) {
                return res.status(400).json({ error: 'Invalid region parameter.' });
            }
        }

        const seasonRaw = req.query.season;
        let season;
        if (seasonRaw !== undefined && seasonRaw !== null && seasonRaw !== '') {
            if (typeof seasonRaw !== 'string' || seasonRaw.trim() === '') {
                return res.status(400).json({ error: 'Invalid season parameter.' });
            }
            season = seasonRaw.trim();
            if (!filterOptions.seasons.includes(season)) {
                return res.status(400).json({ error: 'Invalid season parameter.' });
            }
        }

        const qRaw = req.query.q;
        let q;
        if (qRaw !== undefined && qRaw !== null && qRaw !== '') {
            if (typeof qRaw !== 'string') {
                return res.status(400).json({ error: 'Invalid q parameter.' });
            }
            const trimmedQ = qRaw.trim();
            if (trimmedQ.length === 0) {
                q = undefined;
            } else {
                if (trimmedQ.length > 100) {
                    return res.status(400).json({ error: 'Invalid q parameter.' });
                }
                q = trimmedQ;
            }
        }

        const { data, total, totalPages } = await queryTripsPaginated({
            page: pageParsed,
            limit: limitParsed,
            region,
            season,
            q,
        });

        const hasPrev = totalPages > 0 && pageParsed > 1;
        const hasNext = totalPages > 0 && pageParsed < totalPages;

        return res.status(200).json({
            data,
            page: pageParsed,
            limit: limitParsed,
            total,
            totalPages,
            hasPrev,
            hasNext,
            filters: {
                region: region ?? null,
                season: season ?? null,
                q: q ?? null,
            },
            filterOptions,
        });
    } catch (error) {
        console.error('Failed to fetch trips:', error);
        return res.status(500).json({ error: 'Failed to retrieve trips' });
    }
};

export const getTripByIdApi = async (req, res) => {
    try {
        const { id } = req.params;
        const trip = await getTripById(id);

        if (!trip) {
            return res.status(404).json({ error: 'Trip not found' });
        }

        return res.status(200).json(trip);
    } catch (error) {
        console.error('Failed to fetch trip:', error);
        return res.status(500).json({ error: 'Failed to retrieve trip' });
    }
};

export const getTripSchedulesApi = async (req, res) => {
    try {
        const { id } = req.params;
        const trip = await getTripById(id);
        if (!trip) {
            return res.status(404).json({ error: 'Trip not found' });
        }

        let month;
        if (req.query.month !== undefined && req.query.month !== null && req.query.month !== '') {
            const m = Number(req.query.month);
            if (!Number.isInteger(m) || m < 1 || m > 12) {
                return res.status(400).json({ error: 'Invalid month parameter.' });
            }
            month = m;
        }

        const query = { tripId: id };
        if (month !== undefined) {
            query.month = month;
        }

        const schedules = await getDb()
            .collection('schedules')
            .find(query)
            .toArray();

        return res.status(200).json(schedules);
    } catch (error) {
        console.error('Failed to fetch schedules:', error);
        return res.status(500).json({ error: 'Failed to retrieve schedules' });
    }
};