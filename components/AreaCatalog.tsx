import React, { useState, useMemo, useEffect } from 'react';
import { AreaData, AreaStatus, PropertyType, TransactionType, Coordinates } from '../types';
import { Icons, CONVERSION_ALQUEIRE_GOIANO } from '../constants';
import { analyzeUrbanLaws, geocodeToUTM, reverseGeocodeUTM } from '../services/geminiService';

interface AreaCatalogProps {
  areas: AreaData[];
  setAreas: React.Dispatch<React.SetStateAction<AreaData[]>>;
}

const AreaCatalog: React.FC<AreaCatalogProps> = ({ areas, setAreas }) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('All');
  const [filterTransaction, setFilterTransaction] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<number>(100000000);
  const [selectedArea, setSelectedArea] = useState<AreaData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    totalValue: 0,
    sizeM2: 0,
    location: '',
    utmEasting: 0,
    utmNorthing: 0,
    utmZone: 22,
    utmHemisphere: 'Sul' as 'Sul' | 'Norte',
    polygonCoords: '', 
    realtor: '',
    adLink: '',
    insertDate: new Date().toISOString().split('T')[0],
    surveyDate: new Date().toISOString().split('T')[0],
    observations: '',
    usageType: PropertyType.COMMERCIAL,
    transaction: TransactionType.SALE,
    status: AreaStatus.PROSPECTION,
    lat: 0,
    lng: 0,
    polygonPoints: [] as Coordinates[]
  });

  const [aiLoading, setAiLoading] = useState(false);
  const [geocodingLoading, setGeocodingLoading] = useState(false);

  const filteredAreas = useMemo(() => {
    return areas.filter(area => {
      const matchesSearch = area.name.toLowerCase().includes(search.toLowerCase()) || area.id.includes(search);
      const matchesType = filterType === 'All' || area.usageType === filterType;
      const matchesTransaction = filterTransaction === 'All' || area.transaction === filterTransaction;
      const matchesPrice = area.totalValue <= priceRange;
      return matchesSearch && matchesType && matchesTransaction && matchesPrice;
    });
  }, [areas, search, filterType, filterTransaction, priceRange]);

  const resetForm = () => {
    setFormData({
      name: '', totalValue: 0, sizeM2: 0, location: '',
      utmEasting: 0, utmNorthing: 0, utmZone: 22, utmHemisphere: 'Sul',
      polygonCoords: '', realtor: '', adLink: '',
      insertDate: new Date().toISOString().split('T')[0],
      surveyDate: new Date().toISOString().split('T')[0],
      observations: '', usageType: PropertyType.COMMERCIAL,
      transaction: TransactionType.SALE, status: AreaStatus.PROSPECTION,
      lat: 0, lng: 0, polygonPoints: []
    });
    setEditingId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleDeleteArea = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (window.confirm('Deseja excluir permanentemente este ativo imobiliário do catálogo? Esta ação não pode ser desfeita.')) {
      setAreas(prev => prev.filter(a => a.id !== id));
      if (selectedArea?.id === id) setSelectedArea(null);
      setOpenActionMenuId(null);
    }
  };

  const handleLoadGeometryFromMap = () => {
    const savedGeometry = localStorage.getItem('geoviabilidade_last_drawing');
    if (savedGeometry) {
      const points = JSON.parse(savedGeometry) as Coordinates[];
      if (points.length > 0) {
        setFormData(prev => ({ 
          ...prev, 
          polygonPoints: points, 
          polygonCoords: points.map(p => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`).join('|'),
          lat: points[0].lat, lng: points[0].lng
        }));
        alert(`Geometria com ${points.length} pontos importada com sucesso.`);
      }
    } else {
      alert("Nenhum desenho ativo encontrado no Mapa Interativo.");
    }
  };

  const handleLocationBlur = async () => {
    if (!formData.location || formData.location.length < 5) return;
    setGeocodingLoading(true);
    try {
      const data = await geocodeToUTM(formData.location);
      if (data) {
        setFormData(prev => ({
          ...prev,
          utmEasting: data.utmE || prev.utmEasting,
          utmNorthing: data.utmN || prev.utmNorthing,
          utmZone: data.utmZone || prev.utmZone,
          utmHemisphere: (data.utmHemisphere?.toLowerCase().includes('norte') ? 'Norte' : 'Sul') as 'Norte' | 'Sul',
          lat: data.lat || prev.lat, lng: data.lng || prev.lng
        }));
      }
    } catch (err) {
      console.error("Erro ao geocodificar UTM:", err);
    } finally {
      setGeocodingLoading(false);
    }
  };

  const handleUTMBlur = async () => {
    if (!formData.utmEasting || !formData.utmNorthing) return;
    setGeocodingLoading(true);
    try {
      const address = await reverseGeocodeUTM(
        formData.utmEasting, 
        formData.utmNorthing, 
        formData.utmZone, 
        formData.utmHemisphere
      );
      if (address) {
        setFormData(prev => ({ ...prev, location: address }));
      }
    } catch (err) {
      console.error("Erro ao converter UTM para endereço:", err);
    } finally {
      setGeocodingLoading(false);
    }
  };

  const handleEdit = (area: AreaData, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingId(area.id);
    setFormData({
      name: area.name, totalValue: area.totalValue, sizeM2: area.sizeM2, location: area.location || '',
      utmEasting: area.utmEasting || 0, utmNorthing: area.utmNorthing || 0, utmZone: area.utmZone || 22, utmHemisphere: area.utmHemisphere || 'Sul',
      polygonCoords: area.polygon?.length > 0 ? area.polygon.map(p => `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`).join('|') : '',
      polygonPoints: area.polygon || [], realtor: area.realtor, adLink: area.adLink,
      insertDate: area.insertDate, surveyDate: area.surveyDate, observations: area.technicalNotes,
      usageType: area.usageType, transaction: area.transaction, status: area.status,
      lat: area.coordinates.lat, lng: area.coordinates.lng
    });
    setIsModalOpen(true);
    setOpenActionMenuId(null);
  };

  const handleSaveArea = () => {
    if (!formData.name || formData.sizeM2 <= 0) {
      alert("Por favor, preencha o nome e a metragem da área.");
      return;
    }
    const calculatedPricePerM2 = formData.totalValue / formData.sizeM2;
    const calculatedAlqueires = formData.sizeM2 / CONVERSION_ALQUEIRE_GOIANO;

    const newArea: AreaData = {
      id: editingId || `A-${Math.floor(Math.random() * 900) + 100}`,
      name: formData.name, status: formData.status,
      coordinates: { lat: formData.lat || -16.6868, lng: formData.lng || -49.2647 }, 
      polygon: formData.polygonPoints, location: formData.location,
      sizeM2: formData.sizeM2, sizeAlqueire: calculatedAlqueires,
      totalValue: formData.totalValue, pricePerM2: calculatedPricePerM2,
      pricePerAlqueire: formData.totalValue / calculatedAlqueires || 0,
      usageType: formData.usageType, transaction: formData.transaction,
      insertDate: formData.insertDate, surveyDate: formData.surveyDate,
      lastUpdate: new Date().toISOString().split('T')[0],
      realtor: formData.realtor || 'Não informado', adLink: formData.adLink || '#',
      acceptsExchange: false, isAvailable: true, surroundingsContext: `Localizado em ${formData.location}.`,
      technicalNotes: formData.observations,
      utmEasting: formData.utmEasting, utmNorthing: formData.utmNorthing,
      utmZone: formData.utmZone, utmHemisphere: formData.utmHemisphere
    };

    if (editingId) {
      setAreas(prev => prev.map(a => a.id === editingId ? newArea : a));
    } else {
      setAreas(prev => [newArea, ...prev]);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const handleFetchUrbanParams = async () => {
    if (!formData.location) return;
    setAiLoading(true);
    try {
      const result = await analyzeUrbanLaws(formData.location, "Informação do Campo");
      if (result && result.fullReport) {
        setFormData(prev => ({ 
          ...prev, 
          observations: prev.observations + "\n\n--- ANÁLISE URBANÍSTICA ATUALIZADA (IA) ---\n" + (result.fullReport || '') 
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const toggleActionMenu = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenActionMenuId(openActionMenuId === id ? null : id);
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-white">
      <div className={`flex-1 flex flex-col transition-all duration-300 ${selectedArea ? 'mr-[450px]' : ''}`}>
        <div className="p-8 h-full overflow-y-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Catálogo de Áreas Georreferenciadas</h2>
              <p className="text-slate-500 text-sm font-medium">Gestão centralizada de ativos imobiliários e glebas.</p>
            </div>
            <button onClick={handleOpenAdd} className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl text-xs font-bold shadow-xl shadow-slate-200 transition-all flex items-center gap-2">
              <span className="text-lg leading-none">+</span> Nova Área de Empreendimento
            </button>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 mb-8 grid grid-cols-1 md:grid-cols-4 gap-6 items-end shadow-sm">
            <div className="md:col-span-1">
              <label className="block text-[10px] font-black text-slate-400 uppercase mb-2 tracking-widest">Pesquisar</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icons.Search /></span>
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome ou ID..." className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-4 focus:ring-slate-900/5 outline-none transition-all" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-visible mb-12">
            <div className="overflow-x-auto overflow-y-visible">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest border-b border-slate-100">
                    <th className="px-8 py-5">Identificação & Comercial</th>
                    <th className="px-8 py-5">Status Operacional</th>
                    <th className="px-8 py-5">Área & Tipologia</th>
                    <th className="px-8 py-5">Avaliação Financeira</th>
                    <th className="px-8 py-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAreas.map(area => (
                    <tr key={area.id} className={`hover:bg-slate-50/50 transition-all group cursor-pointer ${selectedArea?.id === area.id ? 'bg-blue-50/50' : ''}`} onClick={() => setSelectedArea(area)}>
                      <td className="px-8 py-6">
                        <div className="font-bold text-slate-900 text-sm mb-1">{area.name}</div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                           <span className="bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-black uppercase">{area.id}</span>
                           <span>{area.location}</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${area.status === AreaStatus.IN_PROGRESS ? 'bg-blue-600 text-white border-blue-400' : 'bg-white text-slate-500 border-slate-200 shadow-sm'}`}>
                          {area.status}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="text-xs text-slate-800 font-bold mb-1">{area.usageType}</div>
                        <div className="text-[10px] text-slate-400 font-medium">{area.sizeM2.toLocaleString('pt-BR')} m²</div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="text-xs text-slate-900 font-black">R$ {area.totalValue.toLocaleString('pt-BR')}</div>
                        <div className="text-[10px] text-blue-600 font-bold mt-1">R$ {area.pricePerM2.toFixed(2)}/m²</div>
                      </td>
                      <td className="px-8 py-6 text-right relative">
                        <button 
                          onClick={(e) => toggleActionMenu(area.id, e)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                        >
                          Ações
                        </button>
                        {openActionMenuId === area.id && (
                          <div className="absolute right-8 top-16 w-48 bg-white border border-slate-200 rounded-[20px] shadow-2xl z-50 overflow-hidden py-2 animate-in fade-in slide-in-from-top-2 duration-200">
                            <button onClick={(e) => { e.stopPropagation(); setSelectedArea(area); setOpenActionMenuId(null); }} className="w-full text-left px-5 py-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3">
                              <Icons.ChevronRight /> Ver Detalhes
                            </button>
                            <button onClick={(e) => handleEdit(area, e)} className="w-full text-left px-5 py-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-3">
                              <Icons.Edit /> Editar Ativo
                            </button>
                            <div className="h-px bg-slate-100 my-1 mx-2"></div>
                            <button onClick={(e) => handleDeleteArea(area.id, e)} className="w-full text-left px-5 py-2.5 text-[11px] font-bold text-red-600 hover:bg-red-50 transition-colors flex items-center gap-3">
                              <Icons.Trash /> Excluir Área
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-5xl overflow-hidden animate-in fade-in zoom-in duration-300 my-8">
            <div className="bg-slate-50 px-10 py-8 border-b border-slate-200 flex justify-between items-center">
               <div>
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight">{editingId ? 'Editar Parâmetros da Área' : 'Novo Cadastro de Área'}</h3>
                 <p className="text-[11px] text-slate-400 mt-1.5 font-bold uppercase tracking-[0.2em]">Geolocalização UTM e Automação de Dados</p>
               </div>
               <button onClick={() => setIsModalOpen(false)} className="p-3 hover:bg-slate-200 rounded-2xl text-slate-400 transition-all">
                  <Icons.X />
               </button>
            </div>
            
            <div className="p-10 grid grid-cols-1 md:grid-cols-4 gap-6 overflow-y-auto max-h-[65vh] custom-scrollbar">
               <div className="md:col-span-4 flex justify-between items-center mb-2">
                 <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] border-b border-blue-100 pb-2">Identificação Principal</h4>
                 <button onClick={handleLoadGeometryFromMap} className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border border-blue-100 hover:bg-blue-100 transition-all flex items-center gap-2">
                    <Icons.Map /> Importar Geometria do Mapa
                 </button>
               </div>
               <div className="md:col-span-2">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Nome do Imóvel / Projeto</label>
                 <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="Ex: Galpão Logístico" className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none font-medium" />
               </div>
               <div className="md:col-span-2">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Localização (Cidade/Bairro) - Autocompletar UTM</label>
                 <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input type="text" value={formData.location} onBlur={handleLocationBlur} onChange={(e) => setFormData({...formData, location: e.target.value})} placeholder="Ex: Goiânia / Setor Central" className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none font-medium" />
                      {geocodingLoading && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>}
                    </div>
                    <button onClick={handleFetchUrbanParams} disabled={aiLoading} className="p-3.5 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition-all disabled:opacity-50">
                      {aiLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Icons.Layers />}
                    </button>
                 </div>
               </div>

               <div className="md:col-span-4 mt-4">
                 <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4 border-b border-blue-100 pb-2">Geolocalização Profissional (UTM)</h4>
               </div>
               <div className="md:col-span-1">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">UTM Easting (X)</label>
                 <input 
                  type="number" 
                  value={formData.utmEasting || ''} 
                  onBlur={handleUTMBlur}
                  onChange={(e) => setFormData({...formData, utmEasting: parseFloat(e.target.value)})} 
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none font-bold" 
                 />
               </div>
               <div className="md:col-span-1">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">UTM Northing (Y)</label>
                 <input 
                  type="number" 
                  value={formData.utmNorthing || ''} 
                  onBlur={handleUTMBlur}
                  onChange={(e) => setFormData({...formData, utmNorthing: parseFloat(e.target.value)})} 
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none font-bold" 
                 />
               </div>
               <div className="md:col-span-1">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Zona UTM</label>
                 <input type="number" value={formData.utmZone || ''} onBlur={handleUTMBlur} onChange={(e) => setFormData({...formData, utmZone: parseInt(e.target.value)})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm outline-none font-bold" />
               </div>
               <div className="md:col-span-1">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Hemisfério</label>
                 <select value={formData.utmHemisphere} onBlur={handleUTMBlur} onChange={(e) => setFormData({...formData, utmHemisphere: e.target.value as 'Sul' | 'Norte'})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none">
                    <option value="Sul">Sul</option>
                    <option value="Norte">Norte</option>
                 </select>
               </div>

               <div className="md:col-span-4 mt-4">
                 <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4 border-b border-blue-100 pb-2">Classificação & Status Operacional</h4>
               </div>
               <div className="md:col-span-2">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Tipo de Uso</label>
                 <select 
                  value={formData.usageType} 
                  onChange={(e) => setFormData({...formData, usageType: e.target.value as PropertyType})} 
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none"
                 >
                    {Object.values(PropertyType).map(type => <option key={type} value={type}>{type}</option>)}
                 </select>
               </div>
               <div className="md:col-span-2">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Status Operacional</label>
                 <select 
                  value={formData.status} 
                  onChange={(e) => setFormData({...formData, status: e.target.value as AreaStatus})} 
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none"
                 >
                    {Object.values(AreaStatus).map(status => <option key={status} value={status}>{status}</option>)}
                 </select>
               </div>

               <div className="md:col-span-4 mt-4">
                 <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4 border-b border-blue-100 pb-2">Dimensões & Avaliação Financeira</h4>
               </div>
               <div className="md:col-span-1">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Área (m²)</label>
                 <input type="number" value={formData.sizeM2 || ''} onChange={(e) => setFormData({...formData, sizeM2: Number(e.target.value)})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black" />
               </div>
               <div className="md:col-span-1">
                 <label className="block text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Valor Total (R$)</label>
                 <input type="number" value={formData.totalValue || ''} onChange={(e) => setFormData({...formData, totalValue: Number(e.target.value)})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black" />
               </div>

               <div className="md:col-span-4 mt-4">
                 <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-[0.2em] mb-4 border-b border-blue-100 pb-2">Notas Técnicas IA</h4>
                 <textarea value={formData.observations} onChange={(e) => setFormData({...formData, observations: e.target.value})} rows={6} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium outline-none resize-none" placeholder="Relatórios e zoneamento gerados automaticamente..." />
               </div>
            </div>

            <div className="p-10 bg-slate-50 border-t border-slate-200 flex justify-end gap-4">
               <button onClick={() => setIsModalOpen(false)} className="px-8 py-4 text-slate-500 font-black text-[10px] uppercase tracking-widest">Cancelar</button>
               <button onClick={handleSaveArea} className="bg-slate-900 text-white px-10 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all">Salvar Ativo</button>
            </div>
          </div>
        </div>
      )}

      {/* PAINEL DE DETALHES DA ÁREA (SIDEBAR) */}
      <aside className={`fixed top-14 right-0 h-[calc(100vh-3.5rem)] bg-white border-l border-slate-200 shadow-2xl transition-all duration-300 transform z-20 overflow-y-auto ${selectedArea ? 'translate-x-0 w-[450px]' : 'translate-x-full w-0'}`}>
        {selectedArea && (
          <div className="p-8 pb-20">
            <div className="flex justify-between items-start mb-6">
               <h3 className="text-xl font-black text-slate-900 leading-tight pr-8 uppercase tracking-tighter">{selectedArea.name}</h3>
               <button onClick={() => setSelectedArea(null)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors">
                  <Icons.X />
               </button>
            </div>

            <div className="w-full h-56 bg-slate-900 rounded-[32px] mb-8 overflow-hidden relative shadow-2xl border border-slate-800">
               <img src={`https://picsum.photos/id/111/800/600?grayscale&blur=2`} alt="Satellite" className="w-full h-full object-cover opacity-40 grayscale" />
               <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                   <div className="bg-blue-600 text-white p-4 rounded-3xl shadow-2xl mb-4"><Icons.Map /></div>
                   <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em]">Mapa Interativo Sincronizado</p>
               </div>
               <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full text-[8px] font-bold text-white/70 border border-white/10 uppercase tracking-widest">
                  {selectedArea.coordinates.lat.toFixed(6)}, {selectedArea.coordinates.lng.toFixed(6)}
               </div>
            </div>

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <div className="p-5 bg-slate-50 rounded-[24px] border border-slate-100 hover:border-blue-200 transition-all">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Investimento Total</p>
                        <p className="text-xl font-black text-slate-900 tracking-tighter">R$ {selectedArea.totalValue.toLocaleString('pt-BR')}</p>
                        <p className="text-[9px] font-bold text-blue-600 mt-1">R$ {selectedArea.pricePerM2.toFixed(2)}/m²</p>
                    </div>
                    <div className="p-5 bg-slate-50 rounded-[24px] border border-slate-100 hover:border-blue-200 transition-all">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Área Geométrica</p>
                        <p className="text-xl font-black text-slate-900 tracking-tighter">{selectedArea.sizeM2.toLocaleString('pt-BR')} m²</p>
                        <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase">{selectedArea.sizeAlqueire.toFixed(2)} ALQ. GO</p>
                    </div>
                </div>

                <div className="p-5 border border-slate-100 rounded-[24px] bg-slate-50/50">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Dados do Mapa Interativo (UTM)</h4>
                    <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                       <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">UTM Easting (X)</p>
                          <p className="text-xs font-bold text-slate-700">{selectedArea.utmEasting || 'N/A'}</p>
                       </div>
                       <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">UTM Northing (Y)</p>
                          <p className="text-xs font-bold text-slate-700">{selectedArea.utmNorthing || 'N/A'}</p>
                       </div>
                       <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Zona / Hemisfério</p>
                          <p className="text-xs font-bold text-slate-700">{selectedArea.utmZone || '22'} {selectedArea.utmHemisphere || 'Sul'}</p>
                       </div>
                       <div>
                          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Datum Geodésico</p>
                          <p className="text-xs font-bold text-slate-700">SIRGAS 2000</p>
                       </div>
                    </div>
                </div>

                <div className="p-6 bg-slate-900 text-white rounded-[32px] shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-20 h-20 bg-blue-600/20 blur-2xl"></div>
                    <h4 className="text-[10px] font-black uppercase tracking-[0.2em] mb-3 text-blue-400 flex items-center gap-2">
                       <Icons.Calculator /> Resumo Técnico IA
                    </h4>
                    <p className="text-[11px] leading-relaxed font-medium text-white/80 line-clamp-6 italic">
                       {selectedArea.technicalNotes || 'Nenhum resumo técnico disponível para este ativo imobiliário.'}
                    </p>
                </div>

                <div className="pt-4 flex flex-col gap-3">
                   <button onClick={() => handleEdit(selectedArea)} className="w-full flex items-center justify-center gap-3 bg-slate-900 text-white py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl">
                     EDITAR DADOS DO ATIVO <Icons.Edit />
                   </button>
                   <button onClick={() => handleDeleteArea(selectedArea.id)} className="w-full flex items-center justify-center gap-3 bg-red-50 text-red-600 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-red-100 transition-all border border-red-100">
                     EXCLUIR ÁREA PERMANENTEMENTE <Icons.Trash />
                   </button>
                </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default AreaCatalog;