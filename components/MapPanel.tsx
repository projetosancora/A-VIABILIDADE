import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Icons, CONVERSION_ALQUEIRE_GOIANO } from '../constants';
import { AreaData, AreaStatus, PropertyType, TransactionType, Coordinates } from '../types';

interface MapPanelProps {
  areas: AreaData[];
  onAddArea: (area: AreaData) => void;
}

declare global {
  interface Window {
    google: any;
    gm_authFailure: () => void;
  }
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}

const MapPanel: React.FC<MapPanelProps> = ({ areas, onAddArea }) => {
  const [mapLoaded, setMapLoaded] = useState(false);
  const [hasValidKey, setHasValidKey] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [drawingMode, setDrawingMode] = useState(false);
  const [currentPolygonPoints, setCurrentPolygonPoints] = useState<Coordinates[]>([]);
  const [isSavingDrawing, setIsSavingDrawing] = useState(false);
  const [drawnAreaName, setDrawnAreaName] = useState('');
  const [saved, setSaved] = useState(false);

  const mapRef = useRef<any>(null);
  const googleMapRef = useRef<HTMLDivElement>(null);
  const drawingPolygonRef = useRef<any>(null);
  const vertexMarkersRef = useRef<any[]>([]);
  const catalogPolygonsRef = useRef<{ [key: string]: any }>({});

  // Sincroniza o desenho atual com o localStorage para que o Catálogo de Áreas possa importar
  useEffect(() => {
    if (currentPolygonPoints.length > 0) {
      localStorage.setItem('geoviabilidade_last_drawing', JSON.stringify(currentPolygonPoints));
    } else {
      localStorage.removeItem('geoviabilidade_last_drawing');
    }
  }, [currentPolygonPoints]);

  // Monitora falhas de autenticação
  useEffect(() => {
    window.gm_authFailure = () => {
      setAuthError("A Maps JavaScript API retornou erro de autenticação. Verifique se a chave do projeto possui esta API ativada.");
      setHasValidKey(false);
    };
  }, []);

  const loadGoogleMapsScript = useCallback(() => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) return;

    if (window.google && window.google.maps) {
      setMapLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry,drawing&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => setMapLoaded(true);
    script.onerror = () => setAuthError("Falha ao carregar script do Google Maps.");
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    const checkKey = async () => {
      const selected = await window.aistudio.hasSelectedApiKey();
      if (selected) {
        setHasValidKey(true);
        loadGoogleMapsScript();
      }
    };
    checkKey();
  }, [loadGoogleMapsScript]);

  const handleOpenKeySelector = async () => {
    await window.aistudio.openSelectKey();
    setHasValidKey(true);
    loadGoogleMapsScript();
  };

  useEffect(() => {
    if (!mapLoaded || !googleMapRef.current || mapRef.current) return;
    try {
      const map = new window.google.maps.Map(googleMapRef.current, {
        center: { lat: -16.6868, lng: -49.2647 },
        zoom: 16,
        mapTypeId: 'hybrid',
        tilt: 45,
        heading: 0,
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true,
        gestureHandling: 'greedy',
        rotateControl: true,
        scaleControl: true
      });
      mapRef.current = map;
    } catch (err) {
      console.error("Map initialization failed", err);
    }
  }, [mapLoaded]);

  useEffect(() => {
    if (!mapRef.current) return;
    const clickListener = mapRef.current.addListener('click', (e: any) => {
      if (!drawingMode) return;
      const newPoint = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      setCurrentPolygonPoints(prev => [...prev, newPoint]);
    });
    return () => window.google.maps.event.removeListener(clickListener);
  }, [drawingMode]);

  useEffect(() => {
    if (!mapRef.current) return;
    vertexMarkersRef.current.forEach(m => m.setMap(null));
    vertexMarkersRef.current = [];
    if (!drawingMode) {
      if (drawingPolygonRef.current) {
        drawingPolygonRef.current.setMap(null);
        drawingPolygonRef.current = null;
      }
      return;
    }
    if (!drawingPolygonRef.current) {
      drawingPolygonRef.current = new window.google.maps.Polygon({
        strokeColor: '#3B82F6',
        strokeOpacity: 0.9,
        strokeWeight: 3,
        fillColor: '#3B82F6',
        fillOpacity: 0.3,
        map: mapRef.current,
        clickable: false
      });
    }
    drawingPolygonRef.current.setPath(currentPolygonPoints);
    currentPolygonPoints.forEach((point, index) => {
      const marker = new window.google.maps.Marker({
        position: point,
        map: mapRef.current,
        draggable: true,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 6,
          fillColor: '#FFFFFF',
          fillOpacity: 1,
          strokeWeight: 2,
          strokeColor: '#2563EB',
        },
        zIndex: 1000
      });
      marker.addListener('drag', (e: any) => {
        const updated = [...currentPolygonPoints];
        updated[index] = { lat: e.latLng.lat(), lng: e.latLng.lng() };
        drawingPolygonRef.current.setPath(updated);
      });
      marker.addListener('dragend', (e: any) => {
        const updated = [...currentPolygonPoints];
        updated[index] = { lat: e.latLng.lat(), lng: e.latLng.lng() };
        setCurrentPolygonPoints(updated);
      });
      marker.addListener('click', () => {
        const updated = currentPolygonPoints.filter((_, i) => i !== index);
        setCurrentPolygonPoints(updated);
      });
      vertexMarkersRef.current.push(marker);
    });
  }, [currentPolygonPoints, drawingMode]);

  useEffect(() => {
    if (!mapRef.current) return;
    const currentIds = new Set(areas.map(a => a.id));
    Object.keys(catalogPolygonsRef.current).forEach(id => {
      if (!currentIds.has(id)) {
        catalogPolygonsRef.current[id].setMap(null);
        delete catalogPolygonsRef.current[id];
      }
    });
    areas.forEach(area => {
      if (area.polygon && area.polygon.length > 0) {
        if (!catalogPolygonsRef.current[area.id]) {
          catalogPolygonsRef.current[area.id] = new window.google.maps.Polygon({
            strokeColor: '#2563EB',
            strokeOpacity: 0.6,
            strokeWeight: 2,
            fillColor: '#3B82F6',
            fillOpacity: 0.1,
            map: mapRef.current
          });
        }
        catalogPolygonsRef.current[area.id].setPath(area.polygon);
      }
    });
  }, [areas, mapLoaded]);

  const calculateDrawnAreaSize = () => {
    if (!window.google || !window.google.maps || currentPolygonPoints.length < 3) return 0;
    const path = currentPolygonPoints.map(p => new window.google.maps.LatLng(p.lat, p.lng));
    return window.google.maps.geometry.spherical.computeArea(path);
  };

  const confirmSaveDrawing = () => {
    if (!drawnAreaName) {
      alert("Informe um nome para a área.");
      return;
    }
    const sizeM2 = calculateDrawnAreaSize();
    const newArea: AreaData = {
      id: `A-G${Math.floor(Math.random() * 900) + 100}`,
      name: drawnAreaName,
      status: AreaStatus.PROSPECTION,
      coordinates: currentPolygonPoints[0],
      polygon: currentPolygonPoints,
      location: 'Localização via Desenho Geográfico',
      sizeM2,
      sizeAlqueire: sizeM2 / CONVERSION_ALQUEIRE_GOIANO,
      totalValue: sizeM2 * 100,
      pricePerM2: 100,
      pricePerAlqueire: 100 * CONVERSION_ALQUEIRE_GOIANO,
      usageType: PropertyType.COMMERCIAL,
      transaction: TransactionType.SALE,
      insertDate: new Date().toISOString().split('T')[0],
      surveyDate: new Date().toISOString().split('T')[0],
      lastUpdate: new Date().toISOString().split('T')[0],
      realtor: 'Digitalização Google Earth',
      adLink: '#',
      acceptsExchange: false,
      isAvailable: true,
      surroundingsContext: 'Área delimitada via mapeamento geoespacial interativo.',
      technicalNotes: 'Geometria sincronizada com imagens de satélite atualizadas.',
      utmZone: 22,
      utmHemisphere: 'Sul'
    };
    onAddArea(newArea);
    setDrawingMode(false);
    setCurrentPolygonPoints([]);
    setIsSavingDrawing(false);
    setDrawnAreaName('');
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (!hasValidKey || authError) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50 p-12 text-center">
        <div className={`w-20 h-20 rounded-3xl flex items-center justify-center text-white mb-8 shadow-2xl ${authError ? 'bg-red-500' : 'bg-blue-600 animate-pulse'}`}>
          <Icons.Map />
        </div>
        <h2 className="text-2xl font-black text-white mb-4 uppercase tracking-tight">
          {authError ? "Erro na Maps API" : "Conexão Google Maps Requerida"}
        </h2>
        <button onClick={handleOpenKeySelector} className="bg-white text-slate-900 px-10 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-blue-600 hover:text-white transition-all">
          CONECTAR GOOGLE CLOUD
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-slate-950 overflow-hidden">
      {!mapLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50">
          <div className="w-10 h-10 border-4 border-slate-800 border-t-blue-600 rounded-full animate-spin mb-4"></div>
          <p className="text-slate-500 font-black uppercase tracking-widest text-[9px]">Injetando Camadas de Satélite...</p>
        </div>
      )}
      <div ref={googleMapRef} className="h-full w-full" />
      <div className="absolute top-8 left-8 flex flex-col gap-4 z-30">
        <div className="bg-white/90 backdrop-blur-xl shadow-2xl rounded-[32px] p-2 flex flex-col border border-white/20">
            <button 
              onClick={() => { setDrawingMode(!drawingMode); if(drawingMode) setCurrentPolygonPoints([]); }} 
              className={`p-5 rounded-[24px] transition-all ${drawingMode ? 'bg-blue-600 text-white shadow-xl scale-110' : 'hover:bg-slate-100 text-slate-600'}`}
            >
              <Icons.Map />
            </button>
        </div>
        {drawingMode && currentPolygonPoints.length > 0 && (
          <button onClick={() => setIsSavingDrawing(true)} className="bg-green-600 text-white p-6 rounded-[32px] shadow-2xl hover:bg-green-700 transition-all flex items-center gap-3">
            <Icons.Sync /> <span className="text-[10px] font-black uppercase tracking-widest">Salvar Gleba</span>
          </button>
        )}
      </div>
      {isSavingDrawing && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-[48px] shadow-2xl p-12 w-full max-w-md animate-in zoom-in duration-300">
            <h3 className="text-3xl font-black text-slate-900 mb-2 uppercase tracking-tight">Geometria Sincronizada</h3>
            <input type="text" autoFocus value={drawnAreaName} onChange={(e) => setDrawnAreaName(e.target.value)} placeholder="Ex: Loteamento BR-060 Norte" className="w-full px-8 py-6 bg-slate-50 border border-slate-200 rounded-3xl text-sm mb-8 font-bold" />
            <div className="flex gap-4">
              <button onClick={() => setIsSavingDrawing(false)} className="flex-1 py-6 text-slate-400 font-black text-[10px] uppercase tracking-widest">Descartar</button>
              <button onClick={confirmSaveDrawing} className="flex-1 py-6 bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest rounded-3xl">Vincular Área</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapPanel;