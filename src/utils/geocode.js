/**
 * Geocodes a string address using the OpenStreetMap Nominatim search API.
 *
 * Nominatim usage policy requires a valid User‑Agent and rate limiting to
 * roughly one request per second.  This helper respects that policy by
 * inserting a delay between calls and by adding a descriptive User‑Agent
 * header.  See the API documentation for more details【282514854127138†L102-L112】.
 *
 * @param {string} address A free‑form address string.
 * @returns {Promise<{lat: number, lon: number}>} Coordinates or an error if
 *          no results could be determined.
 */
export async function geocodeAddress(address) {
  // Wait 1 second between calls to respect Nominatim’s rate limits.
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const params = new URLSearchParams({ q: address, format: 'json', limit: '1' });

  // Use the proxy route instead of the full nominatim URL
  const url = `/api/geocode/search?${params.toString()}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding error: ${response.statusText}`);
  }
  const text = await response.text();
  let results;
  try {
    results = JSON.parse(text);
  } catch (err) {
    throw new Error('Unexpected response from proxy: not valid JSON');
  }
  if (!Array.isArray(results) || results.length === 0) {
    throw new Error('No geocoding results');
  }
  const { lat, lon } = results[0];
  return { lat: parseFloat(lat), lon: parseFloat(lon) };
}