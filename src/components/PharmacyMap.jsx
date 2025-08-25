import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { fetchPharmacies, setSelectedPharmacy } from '../features/pharmaciesSlice';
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
  const loading = useSelector((state) => state.pharmacies.loading);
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
    dispatch(setSelectedPharmacy(pharmacy));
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
      {loading && <div className="loading" style={{ marginLeft: '50px' }}>Loading pharmacies…</div>}
      {error && <div className="error">{error}</div>}
      <MapContainer center={defaultCenter} zoom={defaultZoom} style={{ height: '100%', width: '100%' }}>
        <ChangeMapView center={center} />
        <TileLayer
          attribution='© <a href="https://osm.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {pharmacies
          .filter((p) => p.lat != null && p.lon != null)
          .map((p) => (
            <Marker
              key={p.id}
              position={[p.lat, p.lon]}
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
          ))}
        {/* Optional viewport watcher for dynamic loading – disabled by default. */}
        <ViewportWatcher enabled={false} />
      </MapContainer>
      <Sidebar pharmacy={selected} />
    </div>
  );
}