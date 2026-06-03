import React from 'react';

export default function Loader({ text = 'Cargando datos…' }) {
  return (
    <div className="loading-spinner">
      <div className="spinner" />
      <span>{text}</span>
    </div>
  );
}
