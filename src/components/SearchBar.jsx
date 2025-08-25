import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { fetchPharmacies } from '../features/pharmaciesSlice';
import { geocodeAddress } from '../utils/geocode';

/**
 * A simple search bar allowing users to search for pharmacies by US state,
 * city or ZIP code.  Upon submission the appropriate NPI Registry query is
 * dispatched and, if possible, the map is re‑centered around the searched
 * location using the geocode utility.  This component does not itself
 * maintain any Redux state – instead it hands off to the parent via
 * callbacks and dispatches.
 */
export default function SearchBar({ onSetMapCenter }) {
  const dispatch = useDispatch();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('city');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    const payload = {
      taxonomyCode: '3336C0003X',
      limit: 200,
      skip: 0,
    };
    switch (type) {
      case 'state':
        payload.state = trimmed.toUpperCase();
        break;
      case 'city':
        payload.city = trimmed;
        break;
      case 'zip':
        payload.postalCode = trimmed;
        break;
      default:
        break;
    }
    dispatch(fetchPharmacies(payload));
    // Try to recenter the map on the searched location.  Append 'USA' to
    // improve geocoding accuracy.
    try {
      const coords = await geocodeAddress(`${trimmed} USA`);
      if (onSetMapCenter) onSetMapCenter([coords.lat, coords.lon]);
    } catch (err) {
      // If geocoding fails just ignore – the map will remain at its
      // previous location.
    }
    // setQuery('');
  };

  const placeholder =
    type === 'state'
      ? 'e.g. TX'
      : type === 'zip'
      ? 'e.g. 75201'
      : 'e.g. Dallas';

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {/* <option value="state">State</option> */}
          <option value="city">City</option>
          <option value="zip">ZIP</option>
        </select>
      </label>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label="Search query"
      />
      <button type="submit">Search</button>
    </form>
  );
}