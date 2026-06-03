import React, { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import OverviewModule from './modules/overview/OverviewModule.jsx';
import MovilizacionModule from './modules/movilizacion/MovilizacionModule.jsx';
import TrazabilidadModule from './modules/trazabilidad/TrazabilidadModule.jsx';
import GeografiaModule from './modules/geografia/GeografiaModule.jsx';
import GuiasModule from './modules/guias/GuiasModule.jsx';
import EspeciesModule from './modules/especies/EspeciesModule.jsx';

const MODULES = {
  overview:      OverviewModule,
  movilizacion:  MovilizacionModule,
  trazabilidad:  TrazabilidadModule,
  geografia:     GeografiaModule,
  guias:         GuiasModule,
  especies:      EspeciesModule,
};

export default function App() {
  const [activeModule, setActiveModule] = useState('overview');
  const ActiveModule = MODULES[activeModule] || OverviewModule;

  return (
    <div className="app-shell">
      <Header />
      <Sidebar active={activeModule} onSelect={setActiveModule} />
      <main className="main-content">
        <ActiveModule />
      </main>
    </div>
  );
}
