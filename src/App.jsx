import React, { useState } from 'react';
import PharmacyMap from './components/PharmacyMap';
import SearchBar from './components/SearchBar';

/**
 * Main application component.  It composes the search bar and the
 * pharmacy map, and maintains the map centre state when the user
 * searches for a location.  Styling is applied via the global CSS.
 */
export default function App() {
  const [mapCenter, setMapCenter] = useState(null);

  return (
    <div className="app">
      <header>
        <h1>US Pharmacy Locator</h1>
        <SearchBar onSetMapCenter={setMapCenter} />
      </header>
      {/* Pass the map centre to the map component; it will pan when the
          centre changes instead of unmounting and remounting the map. */}
      <PharmacyMap center={mapCenter} />
    </div>
  );
}