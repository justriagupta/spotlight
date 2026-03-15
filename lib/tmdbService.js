const axios = require('axios');

const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

const FALLBACK_MOVIES = [
  { tmdbId: 550, title: 'Fight Club', posterUrl: null, overview: 'An insomniac office worker forms an underground fight club with a soap salesman.', releaseYear: '1999', rating: 8.4 },
  { tmdbId: 680, title: 'Pulp Fiction', posterUrl: null, overview: 'The lives of two mob hitmen, a boxer, and a pair of bandits intertwine.', releaseYear: '1994', rating: 8.5 },
  { tmdbId: 13, title: 'Forrest Gump', posterUrl: null, overview: 'The presidencies of Kennedy and Johnson through the eyes of an Alabama man.', releaseYear: '1994', rating: 8.5 },
  { tmdbId: 278, title: 'The Shawshank Redemption', posterUrl: null, overview: 'Two imprisoned men bond over years, finding solace and eventual redemption.', releaseYear: '1994', rating: 9.3 },
  { tmdbId: 238, title: 'The Godfather', posterUrl: null, overview: 'The aging patriarch of a crime dynasty transfers control to his son.', releaseYear: '1972', rating: 9.2 },
];

async function fetchMoviesForSession(genreId = null, certifications = null) {
  const apiKey = process.env.TMDB_API_KEY;

  if (!apiKey || apiKey === 'your_tmdb_api_key_here') {
    console.warn('No TMDB API key set — using fallback movies');
    return FALLBACK_MOVIES;
  }

  const TARGET = 20;
  const accumulated = [];
  const seenIds = new Set();
  const usedPages = new Set();

  try {
    const baseParams = {
      api_key: apiKey,
      language: 'en-US',
      sort_by: 'popularity.desc',
      'vote_count.gte': 1000,
      'vote_average.gte': 6.5,
      'primary_release_date.gte': '1990-01-01',
    };
    if (Array.isArray(genreId) && genreId.length > 0) baseParams.with_genres = genreId.join('|');
    else if (genreId) baseParams.with_genres = genreId;

    // Probe page 1 to find out how many pages actually exist for this query
    const probe = await axios.get(`${BASE_URL}/discover/movie`, { params: { ...baseParams, page: 1 } });
    const maxPage = Math.min(probe.data.total_pages || 1, 100);

    function pickPage() {
      if (usedPages.size >= maxPage) return null;
      let p;
      do { p = Math.floor(Math.random() * maxPage) + 1; } while (usedPages.has(p));
      usedPages.add(p);
      return p;
    }

    // Process a batch of raw TMDB results: map, fetch certs, filter, accumulate
    async function processBatch(results) {
      const shuffle = [...results];
      for (let i = shuffle.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffle[i], shuffle[j]] = [shuffle[j], shuffle[i]];
      }

      const fresh = shuffle
        .filter((m) => !seenIds.has(m.id))
        .map((movie) => {
          seenIds.add(movie.id);
          return {
            tmdbId: movie.id,
            title: movie.title,
            posterUrl: movie.poster_path ? `${IMAGE_BASE}${movie.poster_path}` : null,
            overview: movie.overview,
            releaseYear: movie.release_date ? movie.release_date.split('-')[0] : 'N/A',
            rating: Math.round(movie.vote_average * 10) / 10,
          };
        });

      if (fresh.length === 0) return;

      const certs = await Promise.all(fresh.map((m) => fetchCertification(m.tmdbId, apiKey)));
      const withCerts = fresh.map((m, i) => ({ ...m, certification: certs[i] }));

      const toAdd = certifications?.length
        ? withCerts.filter((m) => m.certification && certifications.includes(m.certification))
        : withCerts;

      accumulated.push(...toAdd);
    }

    // Start with the probe results
    await processBatch(probe.data.results || []);

    // Keep fetching pairs of pages until we hit TARGET or run out of pages
    while (accumulated.length < TARGET && usedPages.size < maxPage) {
      const p1 = pickPage();
      const p2 = pickPage();
      if (!p1) break;

      const requests = [axios.get(`${BASE_URL}/discover/movie`, { params: { ...baseParams, page: p1 } })];
      if (p2) requests.push(axios.get(`${BASE_URL}/discover/movie`, { params: { ...baseParams, page: p2 } }));

      const responses = await Promise.all(requests);
      for (const res of responses) {
        await processBatch(res.data.results || []);
      }
    }

    if (accumulated.length === 0) return FALLBACK_MOVIES;

    // Final shuffle so card order is randomised
    for (let i = accumulated.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [accumulated[i], accumulated[j]] = [accumulated[j], accumulated[i]];
    }

    return accumulated.slice(0, TARGET);

  } catch (err) {
    console.error('TMDB fetch failed:', err.message);
    return FALLBACK_MOVIES;
  }
}

async function fetchCertification(tmdbId, apiKey) {
  try {
    const { data } = await axios.get(`${BASE_URL}/movie/${tmdbId}/release_dates`, {
      params: { api_key: apiKey },
    });
    const us = data.results?.find((r) => r.iso_3166_1 === 'US');
    return us?.release_dates?.find((rd) => rd.certification)?.certification || null;
  } catch {
    return null;
  }
}

async function fetchWatchProviders(tmdbId) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey || apiKey === 'your_tmdb_api_key_here') return { stream: [], rent: [] };

  try {
    const { data } = await axios.get(`${BASE_URL}/movie/${tmdbId}/watch/providers`, {
      params: { api_key: apiKey },
    });

    const us = data.results?.US;
    if (!us) return { stream: [], rent: [] };

    const format = (list) =>
      (list || []).map((p) => ({
        id: p.provider_id,
        name: p.provider_name,
        logoUrl: `https://image.tmdb.org/t/p/w45${p.logo_path}`,
      }));

    return { stream: format(us.flatrate), rent: format(us.rent) };
  } catch (err) {
    console.error('Watch providers fetch failed:', err.message);
    return { stream: [], rent: [] };
  }
}

async function fetchSimilarMovies(tmdbId) {
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey || apiKey === 'your_tmdb_api_key_here') return FALLBACK_MOVIES;

  try {
    const { data } = await axios.get(`${BASE_URL}/movie/${tmdbId}/recommendations`, {
      params: { api_key: apiKey, language: 'en-US', page: 1 },
    });

    const results = (data.results || []).filter((m) => m.vote_count >= 100);

    for (let i = results.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [results[i], results[j]] = [results[j], results[i]];
    }

    const mapped = results.slice(0, 20).map((movie) => ({
      tmdbId: movie.id,
      title: movie.title,
      posterUrl: movie.poster_path ? `${IMAGE_BASE}${movie.poster_path}` : null,
      overview: movie.overview,
      releaseYear: movie.release_date ? movie.release_date.split('-')[0] : 'N/A',
      rating: Math.round(movie.vote_average * 10) / 10,
    }));

    if (mapped.length === 0) return FALLBACK_MOVIES;

    const certifications = await Promise.all(mapped.map((m) => fetchCertification(m.tmdbId, apiKey)));
    return mapped.map((m, i) => ({ ...m, certification: certifications[i] }));
  } catch (err) {
    console.error('Similar movies fetch failed:', err.message);
    return FALLBACK_MOVIES;
  }
}

module.exports = { fetchMoviesForSession, fetchWatchProviders, fetchSimilarMovies };
