import React from 'react';
import { useDispatch } from 'react-redux';
import { setSelectedPharmacy } from '../features/pharmaciesSlice';

/**
 * Sidebar component for displaying details about the currently selected
 * pharmacy.  When a marker on the map is clicked, the selected pharmacy is
 * stored in the Redux state and passed down to this component as a prop.
 */
export default function Sidebar({ pharmacy }) {
  const dispatch = useDispatch();

  const close = () => {
    dispatch(setSelectedPharmacy(null));
  };

  if (!pharmacy) {
    return null;
  }

  const { name, address, phone, npi } = pharmacy;
  const { line1, line2, city, state, postalCode } = address;

  return (
    <div className="sidebar">
      <button className="close-button" onClick={close} aria-label="Close details">
        ×
      </button>
      <h2>{name}</h2>
      <p>
        {line1}
        {line2 ? `, ${line2}` : ''}
        <br />
        {city}, {state} {postalCode}
      </p>
      {phone && (
        <p>
          <strong>Phone:</strong> {phone}
        </p>
      )}
      <p>
        <strong>NPI:</strong> {npi}
      </p>
    </div>
  );
}