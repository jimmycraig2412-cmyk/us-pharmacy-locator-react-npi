import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import App from './App';
import { store } from './app/store';
import './App.css';

// Entry point for the React application.  It wraps the root component in
// the Redux provider so that the store is available throughout the app
// 【834984731071044†L126-L134】.  We use the new createRoot API introduced
// in React 18.
const container = document.getElementById('root');
const root = createRoot(container);
root.render(
  <Provider store={store}>
    <React.StrictMode>
      <App />
    </React.StrictMode>
  </Provider>
);