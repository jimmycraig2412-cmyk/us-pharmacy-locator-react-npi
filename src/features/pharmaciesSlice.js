import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { geocodeAddress } from '../utils/geocode';

/**
 * Fetches pharmacies from the NPI Registry API.
 *
 * The API supports pagination through the `limit` and `skip` parameters – it
 * returns up to 200 results per request and can skip up to 1000 records
 * 【767666556091085†L40-L45】.  We allow callers to provide a taxonomy code or
 * description as well as optional geographic filters like state, city or zip.
 * Missing latitude/longitude information is supplemented using the
 * OpenStreetMap Nominatim service via the geocode utility.
 */
export const fetchPharmacies = createAsyncThunk(
  'pharmacies/fetchPharmacies',
  async (
    {
      taxonomyCode = '3336C0003X',
      taxonomyDescription = '',
      state = '',
      city = '',
      postalCode = '',
      version = '2.1',
      limit = 200,
      skip = 0,
    },
    { rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams();
      // Only one of taxonomyCode or taxonomyDescription needs to be set.
      if (taxonomyCode) params.append('taxonomy', taxonomyCode);
      if (taxonomyDescription) params.append('taxonomy_description', taxonomyDescription);
      if (state) params.append('state', state);
      if (city) params.append('city', city);
      if (postalCode) params.append('postal_code', postalCode);
      params.append('version', '2.1');
      params.append('limit', String(limit));
      params.append('skip', String(skip));

      // Point to the proxy endpoint on your dev server instead of the full https://npiregistry URL
      const url = `/api/npi/?${params.toString()}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`NPI Registry API error: ${response.statusText}`);
      }
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        throw new Error('Unexpected response from proxy: not valid JSON');
      }
      const results = data?.results || [];

      // Map API results to a simplified pharmacy object.  Use practice
      // addresses when available, otherwise fall back to mailing addresses.
      const mapped = [];
      for (const item of results) {
        const practice = item.addresses?.find((a) => a.address_purpose === 'LOCATION') ||
          item.addresses?.find((a) => a.address_purpose === 'MAILING');

        if (!practice) continue;
        let lat = practice.latitude ? parseFloat(practice.latitude) : null;
        let lon = practice.longitude ? parseFloat(practice.longitude) : null;
        // If coordinates are missing, attempt to geocode the address.
        if (!lat || !lon) {
          let postal = practice.postal_code || '';
          if (postal.length > 5) {
            postal = postal.substring(0, 5);
          }
          // Build normalized address and append USA
          const parts = [
            practice.address_1,
            practice.address_2,
            practice.city,
            practice.state,
            postal,
          ]
            .filter(Boolean)
            .map((p) => p.trim())
            .join(', ');
          const addressString = parts ? `${parts}, USA` : '';
          try {
            const coords = await geocodeAddress(addressString.trim());
            lat = coords.lat;
            lon = coords.lon;
          } catch (err) {
            // If geocoding fails we simply skip coordinates; the marker will not be shown.
            lat = null;
            lon = null;
          }
        }
        mapped.push({
          id: item.number,
          npi: item.number,
          name: item.basic?.organization_name || item.basic?.name || 'Unknown',
          address: {
            line1: practice.address_1,
            line2: practice.address_2,
            city: practice.city,
            state: practice.state,
            postalCode: practice.postal_code,
            country: practice.country_code,
          },
          phone: practice.telephone_number || '',
          lat,
          lon,
        });
      }
      return mapped;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const pharmaciesSlice = createSlice({
  name: 'pharmacies',
  initialState: {
    items: [],
    loading: false,
    error: null,
    selected: null,
  },
  reducers: {
    setSelectedPharmacy(state, action) {
      state.selected = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPharmacies.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPharmacies.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchPharmacies.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setSelectedPharmacy } = pharmaciesSlice.actions;
export default pharmaciesSlice.reducer;