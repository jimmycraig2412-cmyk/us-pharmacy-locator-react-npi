import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

import LoadingSpinner from './LoadingSpinner';
import { fetchPharmacies, setSelectedPharmacy, updatePharmacyLocation } from '../features/pharmaciesSlice';
import { geocodeAddress } from '../utils/geocode';
import Sidebar from './Sidebar';
import ViewportWatcher from './ViewportWatcher';
import 'leaflet/dist/leaflet.css';

// Fix default icon path issues when bundling with webpack.
// See https://leafletjs.com/reference.html#icon-default for details.
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom marker icon using a pill emoji wrapped in a div.  The div is
// centered relative to its anchor point.  You can replace the HTML with
// your own icon or import an image if desired.
const pharmacyIcon = L.divIcon({
  className: 'pharmacy-marker',
  html: '💊',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

/**
 * Renders the interactive map and markers for all pharmacies returned by
 * the current Redux state.  On initial mount it will fetch a set of
 * pharmacies for the default state (Texas).  Clicking on a marker sets
 * the selected pharmacy, causing the sidebar to render.
 */
export default function PharmacyMap({ center }) {
  const dispatch = useDispatch();
  const pharmacies = useSelector((state) => state.pharmacies.items);
  const selected = useSelector((state) => state.pharmacies.selected);
  // const loading = useSelector((state) => state.pharmacies.loading);
  const { loading } = useSelector((state) => state.pharmacies);
  const error = useSelector((state) => state.pharmacies.error);

  useEffect(() => {
    // On mount, load the first batch of pharmacies in Texas as a starting point.
    dispatch(
      fetchPharmacies({
        taxonomyCode: '3336C0003X',
        state: 'TX',
        skip: 0,
        limit: 200,
      })
    );
  }, [dispatch]);

  // Center the map over the contiguous US.  You could adjust this based on the
  // user’s location or search results.
  const defaultCenter = [37.8, -96];
  const defaultZoom = 4;

  const handleMarkerClick = (pharmacy) => {
     if (!pharmacy.lat || !pharmacy.lon) {
      (async () => {
        // Format the address similarly to the thunk’s logic.
        let postal = pharmacy.address.postalCode || '';
        if (postal && postal.length > 5) {
          postal = postal.substring(0, 5);
        }
        const parts = [
          pharmacy.address.line1,
          pharmacy.address.line2,
          pharmacy.address.city,
          pharmacy.address.state,
          postal,
        ]
          .filter(Boolean)
          .map((p) => p.trim())
          .join(', ');
        const addr = parts ? `${parts}, USA` : '';
        try {
          const coords = await geocodeAddress(addr.trim());
          dispatch(
            updatePharmacyLocation({
              id: pharmacy.id,
              lat: coords.lat,
              lon: coords.lon,
            })
          );
          // update the local object so repeated clicks don’t geocode again
          pharmacy.lat = coords.lat;
          pharmacy.lon = coords.lon;
        } catch (err) {
          console.error('Geocoding failed:', err);
        }
        dispatch(setSelectedPharmacy({ ...pharmacy }));
      })();
    } else {
      dispatch(setSelectedPharmacy(pharmacy));
    }
  };

  // A helper component for updating the map view when the centre prop changes.
  function ChangeMapView({ center }) {
    const map = useMap();
    useEffect(() => {
      if (center && Array.isArray(center)) {
        // Pan the map to the new centre; adjust zoom for a closer view.
        map.setView(center, 9, { animate: true });
      }
    }, [center, map]);
    return null;
  }

  return (
    <div className="map-container">
      {/* {loading && <div className="loading" style={{ marginLeft: '50px' }}>Loading pharmacies…</div>} */}
      {loading && <LoadingSpinner message="Loading pharmacies…" />}
      {error && <div className="error" style={{ marginLeft: '50px' }}>{error}</div>}
      <MapContainer center={defaultCenter} zoom={defaultZoom} style={{ height: '100%', width: '100%' }}>
        <ChangeMapView center={center} />
        <TileLayer
          attribution='© <a href="https://osm.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {pharmacies
          // .filter((p) => p.lat != null && p.lon != null)
          .map((p) => {
            // If no coordinates yet, place the marker at the current search centre
            // (or default) so it remains clickable. It will jump to its real
            // location after geocoding.
            const hasCoords = p.lat != null && p.lon != null;
            // Use existing coordinates if present; otherwise fall back to the current
            // centre (from the latest search) or a predefined default.
            const position = hasCoords ? [p.lat, p.lon] : center || defaultCenter;

            return (
              <Marker
                key={p.id}
                position={position}
                icon={pharmacyIcon}
                eventHandlers={{
                  click: () => handleMarkerClick(p),
                }}
              >
                <Popup>
                  <strong>{p.name}</strong>
                  <br />
                  {p.address.line1}
                  {p.address.line2 ? `, ${p.address.line2}` : ''}
                  <br />
                  {p.address.city}, {p.address.state} {p.address.postalCode}
                </Popup>
              </Marker>
            );
          })}
        {/* Optional viewport watcher for dynamic loading – disabled by default. */}
        <ViewportWatcher enabled={false} />
      </MapContainer>
      <Sidebar pharmacy={selected} />
    </div>
  );
}