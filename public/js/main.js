const hookRegionSorter = () => {
    const regionSelect = document.getElementById('region-filter');
    if (regionSelect && regionSelect.tagName === 'SELECT' && regionSelect.options.length > 2) {
        return;
    }
    if (regionSelect && regionSelect.tagName === 'SELECT') {
        regionSelect.addEventListener('change', () => {
            const selectedRegion = regionSelect.value;
            const url = new URL(window.location.href);

            if (selectedRegion && selectedRegion !== 'all') {
                url.searchParams.set('region', selectedRegion);
            } else {
                url.searchParams.delete('region');
            }

            window.location.href = url.toString();
        });
    }
};

const hookSeasonSorter = () => {
    const seasonSelect = document.getElementById('season-filter');
    if (seasonSelect && seasonSelect.tagName === 'SELECT' && seasonSelect.options.length > 2) {
        return;
    }
    if (seasonSelect && seasonSelect.tagName === 'SELECT') {
        seasonSelect.addEventListener('change', () => {
            const selectedSeason = seasonSelect.value;
            const url = new URL(window.location.href);

            if (selectedSeason && selectedSeason !== 'all') {
                url.searchParams.set('season', selectedSeason);
            } else {
                url.searchParams.delete('season');
            }

            window.location.href = url.toString();
        });
    }
};

const buildTrainsApiUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const apiParams = new URLSearchParams();
    const page = params.get('page');
    const search = params.get('search');
    const sortBy = params.get('sortBy');
    const order = params.get('order');

    if (page && /^[1-9]\d*$/.test(page)) {
        apiParams.set('page', page);
    }
    apiParams.set('limit', '10');
    if (search) {
        apiParams.set('search', search);
    }
    if (sortBy) {
        apiParams.set('sortBy', sortBy);
    }
    if (order) {
        apiParams.set('order', order);
    }
    const qs = apiParams.toString();
    return `/api/trains${qs ? `?${qs}` : ''}`;
};

const syncTrainsFormFromUrl = (searchInput, sortBySelect, orderSelect) => {
    const params = new URLSearchParams(window.location.search);
    const search = params.get('search') || '';
    const sortBy = params.get('sortBy') || 'name';
    const order = params.get('order') || 'asc';

    if (searchInput) {
        searchInput.value = search;
    }
    if (sortBySelect) {
        sortBySelect.value = ['name', 'type', 'maxSpeedKmh', 'capacity'].includes(sortBy) ? sortBy : 'name';
    }
    if (orderSelect) {
        orderSelect.value = order === 'desc' ? 'desc' : 'asc';
    }
};

const hookTrainsCatalog = async () => {
    const listEl = document.getElementById('trains-list');
    const templateEl = document.getElementById('train-card-template');
    const loadingEl = document.getElementById('trains-loading');
    const errorEl = document.getElementById('trains-error');
    const emptyEl = document.getElementById('trains-empty');
    const prevBtn = document.getElementById('trains-prev');
    const nextBtn = document.getElementById('trains-next');
    const pageInfoEl = document.getElementById('trains-page-info');
    const paginationEl = document.getElementById('trains-pagination');
    const searchInput = document.getElementById('trains-search');
    const sortBySelect = document.getElementById('trains-sortby');
    const orderSelect = document.getElementById('trains-order');

    if (!listEl || !templateEl) {
        return;
    }

    const loadTrains = async () => {
        if (loadingEl) {
            loadingEl.hidden = false;
        }
        if (errorEl) {
            errorEl.hidden = true;
        }
        if (emptyEl) {
            emptyEl.hidden = true;
        }
        listEl.replaceChildren();

        try {
            const response = await fetch(buildTrainsApiUrl());
            if (response.status === 400) {
                let body = {};
                try {
                    body = await response.json();
                } catch (parseErr) {
                    body = {};
                }
                const msg = body.message || body.error || 'Invalid request parameters';
                throw new Error(msg);
            }
            if (!response.ok) {
                throw new Error(`Failed to load trains (${response.status})`);
            }
            const payload = await response.json();
            const trains = Array.isArray(payload.data) ? payload.data : [];
            const pagination = payload.pagination || {};
            const currentPage = pagination.currentPage || 1;
            const totalPages = pagination.totalPages || 0;
            const hasPrev = Boolean(pagination.hasPreviousPage);
            const hasNext = Boolean(pagination.hasNextPage);

            if (trains.length === 0) {
                if (emptyEl) {
                    emptyEl.hidden = false;
                }
            } else {
                const fragment = document.createDocumentFragment();
                trains.forEach((train) => {
                    const card = templateEl.content.cloneNode(true);
                    const imageEl = card.querySelector('[data-field="image"]');

                    if (imageEl) {
                        imageEl.src = train.imageUrl;
                        imageEl.alt = train.imageAlt || `${train.name} train`;
                    }

                    const setText = (selector, value) => {
                        const el = card.querySelector(selector);
                        if (el) {
                            el.textContent = value ?? '';
                        }
                    };
                    setText('[data-field="name"]', train.name);
                    setText('[data-field="operator"]', train.operator);
                    setText('[data-field="type"]', train.type);
                    setText('[data-field="speed"]', `${train.maxSpeedKmh} km/h`);
                    setText('[data-field="seats"]', `${train.capacity} seats`);
                    setText('[data-field="power"]', train.powerSource);
                    setText('[data-field="description"]', train.description);
                    setText('[data-field="best-for"]', train.bestFor);

                    fragment.appendChild(card);
                });
                listEl.replaceChildren(fragment);
            }

            if (paginationEl && pageInfoEl) {
                if (totalPages <= 0) {
                    paginationEl.hidden = true;
                } else {
                    paginationEl.hidden = false;
                    pageInfoEl.textContent = `Page ${currentPage} of ${totalPages}`;
                }
            }
            if (prevBtn) {
                prevBtn.disabled = !hasPrev;
                prevBtn.dataset.page = String(Math.max(1, currentPage - 1));
            }
            if (nextBtn) {
                nextBtn.disabled = !hasNext;
                nextBtn.dataset.page = String(currentPage + 1);
            }

            if (loadingEl) {
                loadingEl.hidden = true;
            }
        } catch (error) {
            if (loadingEl) {
                loadingEl.hidden = true;
            }
            if (errorEl) {
                errorEl.hidden = false;
                errorEl.textContent = error.message || 'Unable to load trains right now. Please try again in a moment.';
            }
        }
    };

    syncTrainsFormFromUrl(searchInput, sortBySelect, orderSelect);
    await loadTrains();

    const updateUrlAndReload = (mutateParams) => {
        const url = new URL(window.location.href);
        mutateParams(url.searchParams);
        const newUrl = `${url.pathname}${url.searchParams.toString() ? `?${url.searchParams.toString()}` : ''}${url.hash}`;
        window.history.replaceState({}, '', newUrl);
        loadTrains();
    };

    if (searchInput) {
        let searchTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                updateUrlAndReload((params) => {
                    params.delete('page');
                    const v = searchInput.value.trim();
                    if (v) {
                        params.set('search', v);
                    } else {
                        params.delete('search');
                    }
                });
            }, 300);
        });
    }

    if (sortBySelect) {
        sortBySelect.addEventListener('change', () => {
            updateUrlAndReload((params) => {
                params.delete('page');
                if (sortBySelect.value && sortBySelect.value !== 'name') {
                    params.set('sortBy', sortBySelect.value);
                } else {
                    params.delete('sortBy');
                }
            });
        });
    }

    if (orderSelect) {
        orderSelect.addEventListener('change', () => {
            updateUrlAndReload((params) => {
                params.delete('page');
                if (orderSelect.value && orderSelect.value !== 'asc') {
                    params.set('order', orderSelect.value);
                } else {
                    params.delete('order');
                }
            });
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            const params = new URLSearchParams(window.location.search);
            const current = parseInt(params.get('page') || '1', 10);
            if (current > 1 && !prevBtn.disabled) {
                updateUrlAndReload((p) => {
                    p.set('page', String(current - 1));
                });
            }
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const params = new URLSearchParams(window.location.search);
            const current = parseInt(params.get('page') || '1', 10);
            if (!nextBtn.disabled) {
                updateUrlAndReload((p) => {
                    p.set('page', String(current + 1));
                });
            }
        });
    }
};

let tripsAbortController = null;

const buildTripsApiUrl = () => {
    const params = new URLSearchParams(window.location.search);
    const apiParams = new URLSearchParams();
    const page = params.get('page');
    const region = params.get('region');
    const season = params.get('season');
    const q = params.get('q');

    if (page && /^[1-9]\d*$/.test(page)) {
        apiParams.set('page', page);
    }
    if (region) {
        apiParams.set('region', region);
    }
    if (season) {
        apiParams.set('season', season);
    }
    if (q) {
        apiParams.set('q', q);
    }
    const qs = apiParams.toString();
    return `/api/trips${qs ? `?${qs}` : ''}`;
};

const syncTripsFormFromUrl = (regionSelect, seasonSelect, searchInput) => {
    const params = new URLSearchParams(window.location.search);
    const region = params.get('region') || '';
    const season = params.get('season') || '';
    const q = params.get('q') || '';

    if (regionSelect) {
        regionSelect.value = region;
    }
    if (seasonSelect) {
        seasonSelect.value = season;
    }
    if (searchInput) {
        searchInput.value = q;
    }
};

const populateTripsFilterOptions = (regionSelect, seasonSelect, filterOptions) => {
    const params = new URLSearchParams(window.location.search);
    const currentRegion = params.get('region') || '';
    const currentSeason = params.get('season') || '';

    if (regionSelect) {
        regionSelect.innerHTML = '';
        const allRegionOpt = document.createElement('option');
        allRegionOpt.value = '';
        allRegionOpt.textContent = 'All Regions';
        regionSelect.appendChild(allRegionOpt);
        (filterOptions.regions || []).forEach((r) => {
            const opt = document.createElement('option');
            opt.value = r;
            opt.textContent = r.charAt(0).toUpperCase() + r.slice(1);
            regionSelect.appendChild(opt);
        });
        if (currentRegion && (filterOptions.regions || []).includes(currentRegion)) {
            regionSelect.value = currentRegion;
        } else {
            regionSelect.value = '';
        }
    }

    if (seasonSelect) {
        seasonSelect.innerHTML = '';
        const allSeasonOpt = document.createElement('option');
        allSeasonOpt.value = '';
        allSeasonOpt.textContent = 'All Seasons';
        seasonSelect.appendChild(allSeasonOpt);
        (filterOptions.seasons || []).forEach((s) => {
            const opt = document.createElement('option');
            opt.value = s;
            opt.textContent = s.charAt(0).toUpperCase() + s.slice(1);
            seasonSelect.appendChild(opt);
        });
        if (currentSeason && (filterOptions.seasons || []).includes(currentSeason)) {
            seasonSelect.value = currentSeason;
        } else {
            seasonSelect.value = '';
        }
    }
};

const renderTripsCards = (listEl, templateEl, trips) => {
    const fragment = document.createDocumentFragment();
    (trips || []).forEach((trip) => {
        const card = templateEl.content.cloneNode(true);
        const regionClass = trip.region ? `route-card ${trip.region}` : 'route-card';
        const cardRoot = card.querySelector('.route-card');
        if (cardRoot) {
            cardRoot.className = regionClass;
        }

        const setText = (selector, value) => {
            const el = card.querySelector(selector);
            if (el) {
                el.textContent = value ?? '';
            }
        };
        setText('[data-field="name"]', trip.name);
        setText('[data-field="region"]', trip.region);
        setText('[data-field="start-station"]', trip.startStation);
        setText('[data-field="end-station"]', trip.endStation);
        setText('[data-field="duration"]', trip.duration);
        setText('[data-field="distance"]', trip.distance !== undefined && trip.distance !== null ? String(trip.distance) : '');
        setText('[data-field="description"]', trip.description);

        const bestSeasonEl = card.querySelector('[data-field="best-season"]');
        if (bestSeasonEl) {
            bestSeasonEl.textContent = trip.bestSeason ?? '';
        }
        const seasonBadgeEl = card.querySelector('[data-field="season-badge"]');
        if (seasonBadgeEl && trip.bestSeason) {
            seasonBadgeEl.className = `season-badge season-${trip.bestSeason}`;
        } else if (seasonBadgeEl) {
            seasonBadgeEl.className = 'season-badge';
        }

        const highlightsEl = card.querySelector('[data-field="highlights"]');
        if (highlightsEl) {
            highlightsEl.replaceChildren();
            if (Array.isArray(trip.highlights)) {
                trip.highlights.forEach((highlight) => {
                    const span = document.createElement('span');
                    span.className = 'highlight-tag';
                    span.textContent = highlight;
                    highlightsEl.appendChild(span);
                });
            }
        }

        const detailsLinkEl = card.querySelector('[data-field="details-link"]');
        if (detailsLinkEl && trip.id) {
            detailsLinkEl.href = `/trips/${trip.id}`;
        }

        fragment.appendChild(card);
    });
    listEl.replaceChildren(fragment);
};

const hookTripsCatalog = async () => {
    const listEl = document.getElementById('trips-list');
    const templateEl = document.getElementById('trip-card-template');
    const loadingEl = document.getElementById('trips-loading');
    const errorEl = document.getElementById('trips-error');
    const emptyEl = document.getElementById('trips-empty');
    const regionSelect = document.getElementById('region-filter');
    const seasonSelect = document.getElementById('season-filter');
    const searchInput = document.getElementById('trip-search');
    const prevBtn = document.getElementById('trips-prev');
    const nextBtn = document.getElementById('trips-next');
    const pageInfoEl = document.getElementById('trips-page-info');
    const paginationEl = document.getElementById('trips-pagination');

    if (!listEl || !templateEl) {
        return;
    }

    const loadTrips = async () => {
        if (tripsAbortController) {
            tripsAbortController.abort();
        }
        tripsAbortController = new AbortController();
        const signal = tripsAbortController.signal;

        if (loadingEl) {
            loadingEl.hidden = false;
        }
        if (errorEl) {
            errorEl.hidden = true;
        }
        if (emptyEl) {
            emptyEl.hidden = true;
        }

        try {
            const response = await fetch(buildTripsApiUrl(), { signal });
            if (response.status === 400) {
                let body = {};
                try {
                    body = await response.json();
                } catch (parseErr) {
                    body = {};
                }
                throw new Error(body.message || 'Invalid search or filter.');
            }
            if (!response.ok) {
                throw new Error(`Failed to load trips (${response.status})`);
            }
            const payload = await response.json();
            const trips = Array.isArray(payload.data) ? payload.data : [];
            const page = payload.page || 1;
            const totalPages = payload.totalPages || 0;
            const hasPrev = Boolean(payload.hasPrev);
            const hasNext = Boolean(payload.hasNext);
            const filterOptions = payload.filterOptions || { regions: [], seasons: [] };

            populateTripsFilterOptions(regionSelect, seasonSelect, filterOptions);

            if (trips.length === 0) {
                listEl.replaceChildren();
                if (emptyEl) {
                    emptyEl.hidden = false;
                }
            } else {
                renderTripsCards(listEl, templateEl, trips);
            }

            if (paginationEl && pageInfoEl) {
                if (totalPages <= 0) {
                    paginationEl.hidden = true;
                } else {
                    paginationEl.hidden = false;
                    pageInfoEl.textContent = `Page ${page} of ${totalPages}`;
                    if (prevBtn) {
                        prevBtn.disabled = !hasPrev;
                        prevBtn.dataset.page = String(Math.max(1, page - 1));
                    }
                    if (nextBtn) {
                        nextBtn.disabled = !hasNext;
                        nextBtn.dataset.page = String(page + 1);
                    }
                }
            }

            if (loadingEl) {
                loadingEl.hidden = true;
            }
        } catch (error) {
            if (error.name === 'AbortError') {
                return;
            }
            if (loadingEl) {
                loadingEl.hidden = true;
            }
            if (errorEl) {
                errorEl.hidden = false;
                errorEl.textContent = error.message || 'Unable to load trips right now. Please try again in a moment.';
            }
        }
    };

    syncTripsFormFromUrl(regionSelect, seasonSelect, searchInput);
    try {
        await loadTrips();
    } catch (e) {
        if (errorEl) {
            errorEl.hidden = false;
            errorEl.textContent = 'Unable to load trips right now. Please try again in a moment.';
        }
        if (loadingEl) {
            loadingEl.hidden = true;
        }
    }

    const updateUrlAndReload = (mutateParams) => {
        const url = new URL(window.location.href);
        mutateParams(url.searchParams);
        const newUrl = `${url.pathname}${url.searchParams.toString() ? `?${url.searchParams.toString()}` : ''}${url.hash}`;
        window.history.replaceState({}, '', newUrl);
        loadTrips();
    };

    if (regionSelect) {
        regionSelect.addEventListener('change', () => {
            updateUrlAndReload((params) => {
                params.delete('page');
                if (regionSelect.value) {
                    params.set('region', regionSelect.value);
                } else {
                    params.delete('region');
                }
            });
        });
    }
    if (seasonSelect) {
        seasonSelect.addEventListener('change', () => {
            updateUrlAndReload((params) => {
                params.delete('page');
                if (seasonSelect.value) {
                    params.set('season', seasonSelect.value);
                } else {
                    params.delete('season');
                }
            });
        });
    }
    if (searchInput) {
        let searchTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                updateUrlAndReload((params) => {
                    params.delete('page');
                    const v = searchInput.value.trim();
                    if (v) {
                        params.set('q', v);
                    } else {
                        params.delete('q');
                    }
                });
            }, 300);
        });
    }
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            const params = new URLSearchParams(window.location.search);
            const current = parseInt(params.get('page') || '1', 10);
            if (current > 1) {
                updateUrlAndReload((p) => {
                    p.set('page', String(current - 1));
                });
            }
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const params = new URLSearchParams(window.location.search);
            const current = parseInt(params.get('page') || '1', 10);
            updateUrlAndReload((p) => {
                p.set('page', String(current + 1));
            });
        });
    }
};

const hookTripDetailsSchedules = async () => {
    const container = document.getElementById('trip-schedules-container');
    if (!container) {
        return;
    }
    const tripId = container.dataset.tripId;
    const monthSelect = document.getElementById('schedule-month-filter');
    const listEl = document.getElementById('schedules-list');
    const loadingEl = document.getElementById('schedules-loading');
    const errorEl = document.getElementById('schedules-error');
    const emptyEl = document.getElementById('schedules-empty');

    const fetchSchedules = async (month) => {
        if (loadingEl) {
            loadingEl.hidden = false;
        }
        if (errorEl) {
            errorEl.hidden = true;
        }
        if (emptyEl) {
            emptyEl.hidden = true;
        }
        if (listEl) {
            listEl.innerHTML = '';
        }

        try {
            const url = month
                ? `/api/trips/${encodeURIComponent(tripId)}/schedules?month=${encodeURIComponent(month)}`
                : `/api/trips/${encodeURIComponent(tripId)}/schedules`;
            const res = await fetch(url);
            if (!res.ok) {
                throw new Error('Failed to load schedules');
            }
            const schedules = await res.json();
            if (loadingEl) {
                loadingEl.hidden = true;
            }
            if (!Array.isArray(schedules) || schedules.length === 0) {
                if (emptyEl) {
                    emptyEl.hidden = false;
                }
                return;
            }
            if (listEl) {
                const fragment = document.createDocumentFragment();
                schedules.forEach((s) => {
                    const card = document.createElement('div');
                    card.className = 'schedule-card';
                    const times = document.createElement('div');
                    times.className = 'schedule-times';
                    const dep = document.createElement('div');
                    dep.className = 'time-block';
                    const depLabel = document.createElement('span');
                    depLabel.className = 'time-label';
                    depLabel.textContent = 'Departs';
                    const depVal = document.createElement('span');
                    depVal.className = 'time-value';
                    depVal.textContent = s.departureTime || '';
                    dep.appendChild(depLabel);
                    dep.appendChild(depVal);
                    const arrow = document.createElement('span');
                    arrow.className = 'time-arrow';
                    arrow.textContent = '→';
                    const arr = document.createElement('div');
                    arr.className = 'time-block';
                    const arrLabel = document.createElement('span');
                    arrLabel.className = 'time-label';
                    arrLabel.textContent = 'Arrives';
                    const arrVal = document.createElement('span');
                    arrVal.className = 'time-value';
                    arrVal.textContent = s.arrivalTime || '';
                    arr.appendChild(arrLabel);
                    arr.appendChild(arrVal);
                    times.appendChild(dep);
                    times.appendChild(arrow);
                    times.appendChild(arr);
                    const days = document.createElement('div');
                    days.className = 'schedule-days';
                    if (Array.isArray(s.daysOfWeek)) {
                        s.daysOfWeek.forEach((d) => {
                            const badge = document.createElement('span');
                            badge.className = 'day-badge';
                            badge.textContent = String(d).substring(0, 3);
                            days.appendChild(badge);
                        });
                    }
                    const link = document.createElement('a');
                    link.className = 'book-btn';
                    const scheduleId = s.id ?? '';
                    link.href = `/trips/booking/${scheduleId}`;
                    link.textContent = 'Book Now';
                    card.appendChild(times);
                    card.appendChild(days);
                    card.appendChild(link);
                    fragment.appendChild(card);
                });
                listEl.appendChild(fragment);
            }
        } catch (error) {
            if (loadingEl) {
                loadingEl.hidden = true;
            }
            if (errorEl) {
                errorEl.hidden = false;
                errorEl.textContent = 'Unable to load schedules. Please try again.';
            }
        }
    };

    if (monthSelect) {
        monthSelect.addEventListener('change', () => {
            const v = monthSelect.value;
            fetchSchedules(v || undefined);
        });
    }
    fetchSchedules(undefined);
};

document.addEventListener('DOMContentLoaded', () => {
    hookRegionSorter();
    hookSeasonSorter();
    hookTrainsCatalog();
    hookTripsCatalog();
    hookTripDetailsSchedules();
});
