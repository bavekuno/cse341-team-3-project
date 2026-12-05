//src/controllers/trains.js
import { getTrainById as findTrainById, queryTrainsPaginated } from '../models/trains.js';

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

export async function getTrainById(req, res) {
    try {
        const { id } = req.params;

        const trainDoc = await findTrainById(id);

        if (!trainDoc) {
            return res.status(404).json({
                error: 'Train not found',
            });
        }

        return res.status(200).json(trainDoc);
    } catch (error) {
        console.error('Error fetching train:', error);

        return res.status(500).json({
            error: 'Failed to fetch train',
        });
    }
}

export async function getAllTrains(req, res) {
    try {
        const pageParsed = parsePositiveInt(req.query.page, DEFAULT_PAGE, undefined);
        if (pageParsed === null) {
            return res.status(400).json({
                error: 'Invalid pagination parameters',
                message: 'page must be a positive integer',
            });
        }
        const limitParsed = parsePositiveInt(req.query.limit, DEFAULT_LIMIT, MAX_LIMIT);
        if (limitParsed === null) {
            return res.status(400).json({
                error: 'Invalid pagination parameters',
                message: 'limit must be a positive integer and no greater than 50',
            });
        }

        let searchValue = '';
        if (req.query.search !== undefined && req.query.search !== null) {
            if (typeof req.query.search !== 'string') {
                return res.status(400).json({
                    error: 'Invalid search parameter',
                    message: 'search must be a string',
                });
            }
            searchValue = req.query.search.trim();
            if (searchValue.length > 100) {
                return res.status(400).json({
                    error: 'Invalid search parameter',
                    message: 'search must be 100 characters or fewer',
                });
            }
        }

        let sortBy = 'name';
        if (req.query.sortBy !== undefined && req.query.sortBy !== null && req.query.sortBy !== '') {
            if (typeof req.query.sortBy !== 'string') {
                return res.status(400).json({
                    error: 'Invalid sortBy parameter',
                    message: 'sortBy must be one of name, type, maxSpeedKmh, capacity',
                });
            }
            if (!['name', 'type', 'maxSpeedKmh', 'capacity'].includes(req.query.sortBy)) {
                return res.status(400).json({
                    error: 'Invalid sortBy parameter',
                    message: 'sortBy must be one of name, type, maxSpeedKmh, capacity',
                });
            }
            sortBy = req.query.sortBy;
        }

        let order = 'asc';
        if (req.query.order !== undefined && req.query.order !== null && req.query.order !== '') {
            if (typeof req.query.order !== 'string') {
                return res.status(400).json({
                    error: 'Invalid order parameter',
                    message: 'order must be asc or desc',
                });
            }
            if (req.query.order !== 'asc' && req.query.order !== 'desc') {
                return res.status(400).json({
                    error: 'Invalid order parameter',
                    message: 'order must be asc or desc',
                });
            }
            order = req.query.order;
        }

        const { data, totalItems, totalPages } = await queryTrainsPaginated({
            page: pageParsed,
            limit: limitParsed,
            search: searchValue || undefined,
            sortBy,
            order,
        });

        const hasNextPage = totalPages > 0 && pageParsed < totalPages;
        const hasPreviousPage = totalPages > 0 && pageParsed > 1;

        return res.status(200).json({
            data,
            pagination: {
                currentPage: pageParsed,
                limit: limitParsed,
                totalItems,
                totalPages,
                hasNextPage,
                hasPreviousPage,
            },
            query: {
                search: searchValue,
                sortBy,
                order,
            },
        });
    } catch (error) {
        console.error('Error fetching trains:', error);

        return res.status(500).json({
            error: 'Failed to fetch trains',
        });
    }
}
