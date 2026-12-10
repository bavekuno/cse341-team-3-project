import Trip from './schemas/trips.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Retrieve one trip using its unique application-level ID.
export const getTripById = async (id) => {
    return Trip.findOne({ id }).lean();
};

// Retrieve all trips.
export const getAllTrips = async () => {
    return Trip.find({}).lean();
};

export const getTripFilterOptions = async () => {
    const [regions, seasons] = await Promise.all([
        Trip.distinct('region'),
        Trip.distinct('bestSeason'),
    ]);
    return {
        regions: [...regions].filter(Boolean).sort(),
        seasons: [...seasons].filter(Boolean).sort(),
    };
};

export const queryTripsPaginated = async ({ page, limit, region, season, q }) => {
    const filter = {};

    if (region) {
        filter.region = region;
    }
    if (season) {
        filter.bestSeason = season;
    }
    const trimmedQ = typeof q === 'string' ? q.trim() : '';
    if (trimmedQ) {
        const regex = new RegExp(escapeRegex(trimmedQ), 'i');
        filter.$or = [{ name: regex }, { description: regex }];
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
        Trip.find(filter).sort({ name: 1, id: 1 }).skip(skip).limit(limit).lean(),
        Trip.countDocuments(filter),
    ]);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    return { data, total, totalPages };
};
