
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import MapPanel from './components/MapPanel';
import AreaCatalog from './components/AreaCatalog';
import FinancialFeasibility from './components/FinancialFeasibility';
import UrbanAnalysis from './components/UrbanAnalysis';
import ReportsPanel from './components/ReportsPanel';
import { AreaData, AreaStatus, PropertyType, TransactionType } from './types';

const INITIAL_MOCK_AREAS: AreaData[] = [
  {
    id: 'A-001',
    name: 'Área Setor Sul - Goiânia',
    status: AreaStatus.IN_PROGRESS,
    coordinates: { lat: -16.69, lng: -49.25 },
    polygon: [{lat: 20, lng: 30}, {lat: 20, lng: 60}, {lat: 50, lng: 60}, {lat: 50, lng: 30}],
    // Fix: Added missing 'location' property to the mock area object
    location: 'Setor Sul, Goiânia - GO',
    sizeM2: 46049.50,
    sizeAlqueire: 0.95,
    totalValue: 69337800,
    pricePerM2: 1505.72,
    pricePerAlqueire: 72987157.89,
    usageType: PropertyType.COMMERCIAL,
    transaction: TransactionType.SALE,
    insertDate: '2024-01-05',
    surveyDate: '2025-04-01',
    lastUpdate: '2025-04-01',
    realtor: 'Âncora Engenharia',
    adLink: 'https://exemplo.com/anuncio-1',
    acceptsExchange: true,
    isAvailable: true,
    surroundingsContext: 'Entorno consolidado, alta densidade demográfica, próximo ao Setor Marista.',
    technicalNotes: 'Área de alta relevância comercial. Ideal para empreendimentos mixed-use ou sedes corporativas.'
  }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('map');
  const [areas, setAreas] = useState<AreaData[]>(() => {
    const saved = localStorage.getItem('geoviabilidade_areas');
    return saved ? JSON.parse(saved) : INITIAL_MOCK_AREAS;
  });

  const [selectedAreaId, setSelectedAreaId] = useState<string>(() => {
    return localStorage.getItem('geoviabilidade_selected_area_id') || '';
  });

  useEffect(() => {
    localStorage.setItem('geoviabilidade_areas', JSON.stringify(areas));
  }, [areas]);

  useEffect(() => {
    localStorage.setItem('geoviabilidade_selected_area_id', selectedAreaId);
  }, [selectedAreaId]);

  const renderContent = () => {
    switch (activeTab) {
      case 'map':
        return <MapPanel areas={areas} onAddArea={(newArea) => setAreas(prev => [newArea, ...prev])} />;
      case 'catalog':
        return <AreaCatalog areas={areas} setAreas={setAreas} />;
      case 'viability':
        return (
          <FinancialFeasibility 
            areas={areas} 
            selectedAreaId={selectedAreaId} 
            setSelectedAreaId={setSelectedAreaId} 
          />
        );
      case 'urban':
        return (
          <UrbanAnalysis 
            areas={areas} 
            selectedAreaId={selectedAreaId} 
            onNavigateToViability={() => setActiveTab('viability')}
          />
        );
      case 'reports':
        return <ReportsPanel areas={areas} selectedAreaId={selectedAreaId} />;
      default:
        return <MapPanel areas={areas} onAddArea={(newArea) => setAreas(prev => [newArea, ...prev])} />;
    }
  };

  return (
    <div className="flex h-screen w-full bg-white">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="flex-1 relative overflow-hidden flex flex-col">
        <header className="h-14 border-b border-slate-200 px-6 flex items-center justify-between bg-white z-10 shrink-0 print:hidden">
          <div className="flex items-center gap-4">
             <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Projeto Atual:</span>
             <h2 className="text-sm font-semibold text-slate-800 truncate max-w-xs">Distrito Logístico Goiânia Central</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                    <img key={i} src={`https://picsum.photos/id/${i+50}/32/32`} className="w-8 h-8 rounded-full border-2 border-white" alt="Team" />
                ))}
            </div>
            <button className="bg-slate-900 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors">COMPARTILHAR</button>
          </div>
        </header>
        
        <div className="flex-1 overflow-hidden">
            {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
