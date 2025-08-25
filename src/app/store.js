import { configureStore } from '@reduxjs/toolkit';
import pharmaciesReducer from '../features/pharmaciesSlice';

/**
 * Configures the Redux store for the application.  By centralising state in a
 * single store we make it easy to share data between components and handle
 * asynchronous actions.  See the Redux toolkit docs for more details
 * 【834984731071044†L64-L67】.
 */
export const store = configureStore({
  reducer: {
    pharmacies: pharmaciesReducer,
  },
});

export default store;