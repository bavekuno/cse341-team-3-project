import Trip from './schemas/trips.js';

// Retrieve one trip using its unique application-level ID.
export const getTripById = async (id) => {
    return Trip.findOne({ id }).lean();
};

// Retrieve all trips.
export const getAllTrips = async () => {
    return Trip.find({}).lean();
};

export const queryTripsPaginated = async ({ page, limit }) => {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
        Trip.find({}).sort({ name: 1, id: 1 }).skip(skip).limit(limit).lean(),
        Trip.countDocuments({}),
    ]);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    return { data, total, totalPages };
};
