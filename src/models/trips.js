import Trip from './schemas/trips.js';

// Retrieve one trip using its unique application-level ID.
export const getTripById = async (id) => {
    return Trip.findOne({ id }).lean();
};

// Retrieve all trips.
export const getAllTrips = async () => {
    return Trip.find({}).lean();
};

// Retrieve all distinct regions.
export const getTripRegions = async () => {
    return Trip.distinct('region');
};

// Retrieve all distinct best seasons.
export const getTripSeasons = async () => {
    return Trip.distinct('bestSeason');
};

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const queryTrips = async ({ page, limit, region, season, q }) => {
    const filter = {};
    if (region) {
        filter.region = region;
    }
    if (season) {
        filter.bestSeason = season;
    }
    if (q) {
        const safe = escapeRegExp(q);
        const regex = new RegExp(safe, 'i');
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

export const getTripFilterOptions = async () => {
    const [regionsRaw, seasonsRaw] = await Promise.all([
        Trip.distinct('region'),
        Trip.distinct('bestSeason'),
    ]);
    const regions = [...new Set(regionsRaw.filter((r) => typeof r === 'string' && r.length > 0))].sort();
    const seasons = [...new Set(seasonsRaw.filter((s) => typeof s === 'string' && s.length > 0))].sort();
    return { regions, seasons };
};
