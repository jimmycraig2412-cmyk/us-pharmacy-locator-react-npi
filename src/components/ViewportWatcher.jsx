import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useMapEvents } from 'react-leaflet';
import { fetchPharmacies } from '../features/pharmaciesSlice';

/**
 * Listens for map move events and triggers new pharmacy searches when the
 * viewport changes significantly.  This is an optional feature – if you
 * prefer to drive data loading via a search bar or dropdown, simply omit
 * this component.  To avoid overloading the NPI API with requests, we
 * throttle calls by comparing the previous state to the current one and
 * requiring a minimum distance or zoom change before firing.
 */
export default function ViewportWatcher({ enabled = false }) {
  const dispatch = useDispatch();

  // Track the last view in a ref so we can decide when to refetch.
  let lastCenter = null;
  let lastZoom = null;

  useMapEvents({
    moveend: (event) => {
      if (!enabled) return;
      const map = event.target;
      const center = map.getCenter();
      const zoom = map.getZoom();
      // If we have previous values and the change is small, skip reloading.
      if (
        lastCenter &&
        lastZoom !== null &&
        map.distance(center, lastCenter) < 5000 &&
        zoom === lastZoom
      ) {
        return;
      }
      lastCenter = center;
      lastZoom = zoom;
      // Dispatch a search based on the approximate state from the center point.
      const approximateState = getStateFromLatLng(center.lat, center.lng);
      dispatch(
        fetchPharmacies({
          taxonomyCode: '3336C0003X',
          state: approximateState,
          skip: 0,
          limit: 200,
        })
      );
    },
  });
  // no visible UI for this component
  return null;
}

/**
 * A simplistic function that returns a US state abbreviation from latitude
 * and longitude.  For demonstration purposes this function only includes
 * rough bounding boxes for a handful of states.  In a production
 * application you would use a proper geospatial library or service.
 */
function getStateFromLatLng(lat, lng) {
  // Bounding boxes for a few example states (minLat, maxLat, minLng, maxLng).
  const states = [
    { code: 'TX', minLat: 25, maxLat: 36.5, minLng: -106.7, maxLng: -93.5 },
    { code: 'CA', minLat: 32, maxLat: 42, minLng: -124.5, maxLng: -114 },
    { code: 'NY', minLat: 40.5, maxLat: 45, minLng: -79.8, maxLng: -71.8 },
    { code: 'FL', minLat: 24.5, maxLat: 31, minLng: -87.6, maxLng: -80 },
  ];
  for (const s of states) {
    if (lat >= s.minLat && lat <= s.maxLat && lng >= s.minLng && lng <= s.maxLng) {
      return s.code;
    }
  }
  // Default to Texas if we can’t determine; this prevents empty searches.
  return 'TX';
}