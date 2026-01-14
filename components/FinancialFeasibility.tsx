
import React, { useState, useMemo, useEffect } from 'react';
import { Icons } from '../constants';
import { AreaData, AreaStatus } from '../types';

interface Building {
  id: string;
  name: string;
  area: number;
}

interface ProjectParameters {
  terrainArea: number;
  plateauArea: number;
  slopeArea: number;
  pavingArea: number;
  lawnArea: number;
  mezzanineArea: number;
  cleaningArea: number;
  cutArea: number;
  fillArea: number;
}

interface FinancialFeasibilityProps {
  areas: AreaData[];
  selectedAreaId: string;
  setSelectedAreaId: (id: string) => void;
}

const FinancialFeasibility: React.FC<FinancialFeasibilityProps> = ({ areas: availableAreas, selectedAreaId, setSelectedAreaId }) => {
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);

  // Inicialização do estado a partir do localStorage ou valores padrão
  const [params, setParams] = useState<ProjectParameters>(() => {
    const saved = localStorage.getItem('geoviabilidade_fin_params');
    return saved ? JSON.parse(saved) : {
      terrainArea: 46049.50,
      plateauArea: 38000.00,
      slopeArea: 8049.50,
      pavingArea: 12000.00,
      lawnArea: 4500.00,
      mezzanineArea: 3952.00,
      cleaningArea: 38000.00,
      cutArea: 15000.00,
      fillArea: 12000.00,
    };
  });

  const [mainBuildings, setMainBuildings] = useState<Building[]>(() => {
    const saved = localStorage.getItem('geoviabilidade_fin_main_buildings');
    return saved ? JSON.parse(saved) : [
      { id: 'mb-1', name: 'Galpão Principal A', area: 32000.00 }
    ];
  });

  const [annexBuildings, setAnnexBuildings] = useState<Building[]>(() => {
    const saved = localStorage.getItem('geoviabilidade_fin_annex_buildings');
    return saved ? JSON.parse(saved) : [
      { id: 'ab-1', name: 'Portaria & Apoio', area: 1500.00 }
    ];
  });

  const [unitCosts, setUnitCosts] = useState(() => {
    const saved = localStorage.getItem('geoviabilidade_fin_unit_costs');
    return saved ? JSON.parse(saved) : {
      landPrice: 1500.00,
      cleaningUnitPrice: 15.50,
      earthworkCutUnitPrice: 12.00,
      earthworkFillUnitPrice: 14.00,
      grassPrice: 45.00,
      earthworkIndirectRate: 3.5,
      earthworkAdminRate: 5.0,
      externalPavingUnitPrice: 195.00,
      externalInstallationsUnitPrice: 85.00,
      mainBuildingUnitPrice: 1650.00,
      annexBuildingUnitPrice: 1800.00,
      projectsUnitPrice: 7.50, 
      constructionIndirectRate: 3.0,
      constructionAdminRate: 8.0,
      taxRate: 14.5, 
      earthworkMarkup: 25.0,
      rentalPricePerM2: 25.00,
      depreciationRate: 80.0, 
      baseConstructionSalePrice: 4455.00,
      municipalTaxRate: 5.0,
      federalTaxRate: 9.25,
    };
  });

  const [manualSalePrice, setManualSalePrice] = useState<number | null>(() => {
    const saved = localStorage.getItem('geoviabilidade_fin_manual_price');
    return saved ? JSON.parse(saved) : null;
  });

  // Efeito para persistência automática
  useEffect(() => {
    localStorage.setItem('geoviabilidade_fin_params', JSON.stringify(params));
    localStorage.setItem('geoviabilidade_fin_main_buildings', JSON.stringify(mainBuildings));
    localStorage.setItem('geoviabilidade_fin_annex_buildings', JSON.stringify(annexBuildings));
    localStorage.setItem('geoviabilidade_fin_unit_costs', JSON.stringify(unitCosts));
    localStorage.setItem('geoviabilidade_fin_manual_price', JSON.stringify(manualSalePrice));
  }, [params, mainBuildings, annexBuildings, unitCosts, manualSalePrice]);

  const updateParam = (field: keyof ProjectParameters, value: string) => {
    if (value === '') {
      setParams(prev => ({ ...prev, [field]: 0 }));
      return;
    }
    const num = parseFloat(value);
    if (!isNaN(num)) setParams(prev => ({ ...prev, [field]: num }));
  };

  const updateCost = (field: keyof typeof unitCosts, value: string) => {
    if (value === '') {
      setUnitCosts(prev => ({ ...prev, [field]: 0 }));
      return;
    }
    const num = parseFloat(value);
    if (!isNaN(num)) setUnitCosts(prev => ({ ...prev, [field]: num }));
  };

  const handleSelectArea = (areaId: string) => {
    setSelectedAreaId(areaId);
    const area = availableAreas.find(a => a.id === areaId);
    if (area) {
      setParams(prev => ({ ...prev, terrainArea: area.sizeM2 }));
      setUnitCosts(prev => ({ ...prev, landPrice: area.pricePerM2 }));
    }
  };

  const addBuilding = (type: 'main' | 'annex') => {
    const newB: Building = { 
      id: Math.random().toString(36).substr(2, 9), 
      name: `Nova Edificação ${type === 'main' ? 'Principal' : 'Anexa'}`, 
      area: 0 
    };
    if (type === 'main') setMainBuildings([...mainBuildings, newB]);
    else setAnnexBuildings([...annexBuildings, newB]);
  };

  const removeBuilding = (type: 'main' | 'annex', id: string) => {
    if (type === 'main') setMainBuildings(mainBuildings.filter(b => b.id !== id));
    else setAnnexBuildings(annexBuildings.filter(b => b.id !== id));
  };

  const updateBuilding = (type: 'main' | 'annex', id: string, field: 'name' | 'area', value: string) => {
    const updater = (list: Building[]) => list.map(b => b.id === id ? { ...b, [field]: field === 'area' ? parseFloat(value) || 0 : value } : b);
    if (type === 'main') setMainBuildings(updater);
    else setAnnexBuildings(updater);
  };

  const handleManualSave = () => {
    localStorage.setItem('geoviabilidade_fin_params', JSON.stringify(params));
    localStorage.setItem('geoviabilidade_fin_main_buildings', JSON.stringify(mainBuildings));
    localStorage.setItem('geoviabilidade_fin_annex_buildings', JSON.stringify(annexBuildings));
    localStorage.setItem('geoviabilidade_fin_unit_costs', JSON.stringify(unitCosts));
    setShowSaveConfirm(true);
    setTimeout(() => setShowSaveConfirm(false), 3000);
  };

  const totals = useMemo(() => {
    const landTotal = params.terrainArea * unitCosts.landPrice;

    // Custos de Terraplenagem e Infra Geo
    const cleaningTotal = params.cleaningArea * unitCosts.cleaningUnitPrice;
    const cutTotal = params.cutArea * unitCosts.earthworkCutUnitPrice;
    const fillTotal = params.fillArea * unitCosts.earthworkFillUnitPrice;
    const grassAreaTotal = (params.slopeArea + params.lawnArea) * unitCosts.grassPrice;
    
    const earthworkPreliminar = cleaningTotal + cutTotal + fillTotal + grassAreaTotal;
    const earthworkAdminValue = earthworkPreliminar * (unitCosts.earthworkAdminRate / 100);
    const earthworkIndirectValue = earthworkPreliminar * (unitCosts.earthworkIndirectRate / 100);
    const earthworkTotalVenda = earthworkPreliminar + earthworkAdminValue + earthworkIndirectValue;

    const mainBuildingsSum = mainBuildings.reduce((acc, b) => acc + b.area, 0);
    const annexBuildingsSum = annexBuildings.reduce((acc, b) => acc + b.area, 0);
    const totalBuiltArea = mainBuildingsSum + annexBuildingsSum + params.mezzanineArea;
    
    // Custos de Obras Civis
    const mainConstructionTotal = (mainBuildingsSum + params.mezzanineArea) * unitCosts.mainBuildingUnitPrice;
    const annexConstructionTotal = annexBuildingsSum * unitCosts.annexBuildingUnitPrice;
    const pavingTotal = params.pavingArea * unitCosts.externalPavingUnitPrice;
    const installationsTotal = params.pavingArea * unitCosts.externalInstallationsUnitPrice; 
    const projectsTotal = totalBuiltArea * unitCosts.projectsUnitPrice; 
    
    const civilPreliminar = mainConstructionTotal + annexConstructionTotal + pavingTotal + installationsTotal + projectsTotal;
    
    const civilAdminValue = civilPreliminar * (unitCosts.constructionAdminRate / 100);
    const civilIndirectValue = civilPreliminar * (unitCosts.constructionIndirectRate / 100);
    
    const civilTotalVenda = civilPreliminar + civilAdminValue + civilIndirectValue;

    const totalGlobalCostFinal = landTotal + earthworkTotalVenda + civilTotalVenda;

    // Impostos
    const municipalTaxValue = (earthworkAdminValue + civilAdminValue) * (unitCosts.municipalTaxRate / 100);
    const federalTaxValue = (earthworkIndirectValue + civilIndirectValue) * (unitCosts.federalTaxRate / 100);
    const totalTaxes = municipalTaxValue + federalTaxValue;

    // Total Venda Obra
    const totalVendaObra = totalGlobalCostFinal + totalTaxes;

    // PERFORMANCE COMERCIAL - VGV BRUTO agora é igual ao TOTAL VENDA OBRA
    const vgvBruto = totalVendaObra;

    const actualMonthlyRental = unitCosts.rentalPricePerM2 * mainBuildingsSum;
    const annualRentalIncome = actualMonthlyRental * 12;

    // ROI baseado no novo VGV Bruto (Total Venda Obra)
    const annualReturnPercentVGV = vgvBruto > 0 ? (annualRentalIncome / vgvBruto) * 100 : 0;
    const monthlyReturnPercentVGV = vgvBruto > 0 ? (actualMonthlyRental / vgvBruto) * 100 : 0;

    // Cálculos específicos para Valor Venda/m2 e Depreciação
    const valorVendaM2 = mainBuildingsSum > 0 ? (totalGlobalCostFinal / mainBuildingsSum) : 0;
    const totalVendaDepreciacao = totalGlobalCostFinal * (unitCosts.depreciationRate / 100);
    const valorDepreciadoM2 = mainBuildingsSum > 0 ? (totalVendaDepreciacao / mainBuildingsSum) : 0;
    const retornoAnualDepreciado = totalVendaDepreciacao > 0 ? (annualRentalIncome / totalVendaDepreciacao) * 100 : 0;
    const retornoMensalDepreciado = totalVendaDepreciacao > 0 ? (actualMonthlyRental / totalVendaDepreciacao) * 100 : 0;

    return {
      landTotal, cleaningTotal, cutTotal, fillTotal, grassAreaTotal, pavingTotal,
      earthworkPreliminar, earthworkAdminValue, earthworkIndirectValue, earthworkTotalVenda,
      mainConstructionTotal, annexConstructionTotal, installationsTotal, projectsTotal,
      civilPreliminar, civilAdminValue, civilIndirectValue, civilTotalVenda,
      totalGlobalCost: totalGlobalCostFinal,
      municipalTaxValue, federalTaxValue, totalTaxes, totalVendaObra,
      vgvBruto, totalBuiltArea, mainBuildingsSum, annexBuildingsSum,
      actualMonthlyRental, annualRentalIncome, annualReturnPercentVGV, monthlyReturnPercentVGV,
      valorVendaM2, totalVendaDepreciacao, valorDepreciadoM2, retornoAnualDepreciado, retornoMensalDepreciado
    };
  }, [params, unitCosts, mainBuildings, annexBuildings]);

  return (
    <div className="p-8 h-full overflow-y-auto bg-slate-50">
      <div className="max-w-7xl mx-auto space-y-10 pb-20">
        
        <header className="flex justify-between items-end">
          <div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Estudo de Viabilidade Financeira</h2>
            <p className="text-slate-500 text-sm font-medium italic">Análise técnica detalhada de custos, investimentos e rentabilidade com salvamento automático.</p>
          </div>
          <div className="flex gap-3">
             <div className="bg-green-500/10 text-green-600 px-4 py-3 rounded-2xl text-[9px] font-black tracking-widest uppercase flex items-center gap-2 border border-green-500/20">
                <Icons.Sync /> DADOS SINCRONIZADOS
             </div>
             <button className="bg-blue-600 text-white px-8 py-3 rounded-2xl text-[10px] font-black tracking-widest uppercase shadow-2xl shadow-blue-500/20">Gerar Relatório AVT</button>
          </div>
        </header>

        {/* 1. SELETOR DE ÁREA DO CATÁLOGO & PARÂMETROS DE ÁREA */}
        <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-12 py-8 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
             <h3 className="text-xs font-black uppercase tracking-[0.2em] text-blue-600 flex items-center gap-3"><Icons.Layout /> Parâmetros de Área</h3>
             
             <div className="flex items-center gap-3 w-full md:w-auto">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Vincular Área do Catálogo:</label>
                <select 
                  value={selectedAreaId}
                  onChange={(e) => handleSelectArea(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 focus:ring-4 focus:ring-blue-500/5 outline-none min-w-[250px]"
                >
                  <option value="">Selecionar área (Em Andamento)...</option>
                  {availableAreas
                    .filter(area => area.status === AreaStatus.IN_PROGRESS)
                    .map(area => (
                      <option key={area.id} value={area.id}>{area.name} ({area.sizeM2.toLocaleString('pt-BR')} m²)</option>
                    ))
                  }
                </select>
             </div>
          </div>
          
          <div className="p-12 grid grid-cols-1 md:grid-cols-4 gap-x-10 gap-y-8">
            {[
              { label: 'Área Terreno (m²)', key: 'terrainArea' },
              { label: 'Pavimentação (m²)', key: 'pavingArea' },
              { label: 'Mezaninos (m²)', key: 'mezzanineArea' },
              { label: 'Taludes (m²)', key: 'slopeArea' },
              { label: 'Canteiros/Gramado (m²)', key: 'lawnArea' },
              { label: 'Limpeza/Bota-fora (m²)', key: 'cleaningArea' },
              { label: 'Corte de Solo (m²)', key: 'cutArea' },
              { label: 'Aterro Compactado (m²)', key: 'fillArea' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-[10px] font-black text-slate-400 uppercase mb-2.5 tracking-widest">{f.label}</label>
                <input 
                  type="number" 
                  step="any"
                  value={params[f.key as keyof ProjectParameters]} 
                  onChange={(e) => updateParam(f.key as keyof ProjectParameters, e.target.value)}
                  className={`w-full px-5 py-4 border border-slate-200 rounded-2xl text-sm font-black text-slate-800 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all ${f.key === 'terrainArea' && selectedAreaId ? 'bg-blue-50/50 border-blue-200' : 'bg-slate-100/50'}`}
                />
              </div>
            ))}
          </div>
        </section>

        {/* 2. EDIFICAÇÕES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
             <div className="px-10 py-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-slate-600 tracking-widest">Edificações Principais</h3>
                <button onClick={() => addBuilding('main')} className="bg-blue-600 text-white px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest">+ ADICIONAR</button>
             </div>
             <div className="p-10 space-y-4 max-h-[300px] overflow-y-auto">
                {mainBuildings.map(b => (
                  <div key={b.id} className="flex gap-4 items-end bg-slate-50 p-4 rounded-2xl border border-slate-100">
                     <div className="flex-1">
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Nome Edificação</label>
                        <input type="text" value={b.name} onChange={(e) => updateBuilding('main', b.id, 'name', e.target.value)} className="w-full bg-transparent border-none text-xs font-bold outline-none" />
                     </div>
                     <div className="w-24">
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Área (m²)</label>
                        <input type="number" step="any" value={b.area} onChange={(e) => updateBuilding('main', b.id, 'area', e.target.value)} className="w-full bg-transparent border-none text-xs font-black outline-none" />
                     </div>
                     <button onClick={() => removeBuilding('main', b.id)} className="text-red-400 hover:text-red-600"><Icons.Trash /></button>
                  </div>
                ))}
             </div>
          </section>

          <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
             <div className="px-10 py-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-slate-600 tracking-widest">Edificações Anexas</h3>
                <button onClick={() => addBuilding('annex')} className="bg-blue-600 text-white px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest">+ ADICIONAR</button>
             </div>
             <div className="p-10 space-y-4 max-h-[300px] overflow-y-auto">
                {annexBuildings.map(b => (
                  <div key={b.id} className="flex gap-4 items-end bg-slate-50 p-4 rounded-2xl border border-slate-100">
                     <div className="flex-1">
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Nome Anexo</label>
                        <input type="text" value={b.name} onChange={(e) => updateBuilding('annex', b.id, 'name', e.target.value)} className="w-full bg-transparent border-none text-xs font-bold outline-none" />
                     </div>
                     <div className="w-24">
                        <label className="block text-[8px] font-black text-slate-400 uppercase mb-1">Área (m²)</label>
                        <input type="number" step="any" value={b.area} onChange={(e) => updateBuilding('annex', b.id, 'area', e.target.value)} className="w-full bg-transparent border-none text-xs font-black outline-none" />
                     </div>
                     <button onClick={() => removeBuilding('annex', b.id)} className="text-red-400 hover:text-red-600"><Icons.Trash /></button>
                  </div>
                ))}
             </div>
          </section>
        </div>

        {/* 3. ORÇAMENTO DETALHADO */}
        <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-separate border-spacing-0">
              <thead>
                <tr className="bg-slate-50/80 text-[9px] uppercase font-black tracking-widest text-slate-400">
                  <th className="px-12 py-5 border-b border-slate-100">Grupo / Item de Investimento</th>
                  <th className="px-12 py-5 border-b border-slate-100 text-center">Unidade Ref.</th>
                  <th className="px-12 py-5 border-b border-slate-100 text-center">Unitário (R$) / Taxa (%)</th>
                  <th className="px-12 py-5 border-b border-slate-100 text-right">Custo Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50/30">
                  <td className="px-12 py-6 text-xs font-black uppercase text-slate-800 tracking-wider">GRUPO: AQUISIÇÃO DO TERRENO</td>
                  <td className="px-12 py-6 text-center text-xs font-mono">{params.terrainArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-6 text-center"><input type="number" step="any" value={unitCosts.landPrice} onChange={(e) => updateCost('landPrice', e.target.value)} className={`w-28 border rounded-xl px-2 py-1 text-xs text-center font-bold outline-none ${selectedAreaId ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-slate-200'}`} /></td>
                  <td className="px-12 py-6 text-right font-black text-slate-900">R$ {totals.landTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-blue-50/20"><td colSpan={4} className="px-12 py-4 text-[10px] font-black text-blue-600 uppercase tracking-widest border-t border-blue-100">GRUPO: TERRAPLENAGEM & INFRA GEO</td></tr>
                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Limpeza com Bota fora</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{params.cleaningArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center"><input type="number" step="any" value={unitCosts.cleaningUnitPrice} onChange={(e) => updateCost('cleaningUnitPrice', e.target.value)} className="w-24 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" /></td>
                  <td className="px-12 py-4 text-right font-bold">{totals.cleaningTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Corte de Solo</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{params.cutArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center"><input type="number" step="any" value={unitCosts.earthworkCutUnitPrice} onChange={(e) => updateCost('earthworkCutUnitPrice', e.target.value)} className="w-24 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" /></td>
                  <td className="px-12 py-4 text-right font-bold">{totals.cutTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Aterro Compactado</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{params.fillArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center"><input type="number" step="any" value={unitCosts.earthworkFillUnitPrice} onChange={(e) => updateCost('earthworkFillUnitPrice', e.target.value)} className="w-24 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" /></td>
                  <td className="px-12 py-4 text-right font-bold">{totals.fillTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Canteiros/Gramados + Taludes</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{(params.slopeArea + params.lawnArea).toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center"><input type="number" step="any" value={unitCosts.grassPrice} onChange={(e) => updateCost('grassPrice', e.target.value)} className="w-24 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" /></td>
                  <td className="px-12 py-4 text-right font-bold">{totals.grassAreaTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
                
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td className="px-12 py-4 text-xs font-black text-slate-800 uppercase tracking-widest pl-16">TOTAL PRELIMINAR</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                  <td className="px-12 py-4 text-center">-</td>
                  <td className="px-12 py-4 text-right font-black text-slate-900">R$ {totals.earthworkPreliminar.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                   <td className="px-12 py-4 text-xs font-black text-blue-600 uppercase tracking-widest pl-16">TAXA DE ADM. DE TERRAPLENAGEM (%)</td>
                   <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                   <td className="px-12 py-4 text-center">
                     <div className="flex items-center justify-center gap-1">
                       <input type="number" step="0.01" value={unitCosts.earthworkAdminRate} onChange={(e) => updateCost('earthworkAdminRate', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                       <span className="text-[10px] font-bold text-slate-400">%</span>
                     </div>
                   </td>
                   <td className="px-12 py-4 text-right font-bold text-slate-900">R$ {totals.earthworkAdminValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                   <td className="px-12 py-4 text-xs font-black text-indigo-600 uppercase tracking-widest pl-16">CUSTO INDIRETO DE TERRAPLENAGEM (%)</td>
                   <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                   <td className="px-12 py-4 text-center">
                     <div className="flex items-center justify-center gap-1">
                       <input type="number" step="0.01" value={unitCosts.earthworkIndirectRate} onChange={(e) => updateCost('earthworkIndirectRate', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                       <span className="text-[10px] font-bold text-slate-400">%</span>
                     </div>
                   </td>
                   <td className="px-12 py-4 text-right font-bold text-slate-900">R$ {totals.earthworkIndirectValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-blue-600 text-white">
                  <td colSpan={3} className="px-12 py-5 font-black uppercase text-[10px] tracking-widest">Total Venda de Terraplenagem</td>
                  <td className="px-12 py-5 text-right font-black text-xl">R$ {totals.earthworkTotalVenda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-slate-50/50"><td colSpan={4} className="px-12 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest border-t border-slate-100">GRUPO: OBRAS CIVIS & INFRAESTRUTURA</td></tr>
                
                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16 font-bold">Custo das Construções Principais</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{(totals.mainBuildingsSum + params.mezzanineArea).toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-[10px] font-black text-slate-400">R$/m²:</span>
                      <input type="number" step="any" value={unitCosts.mainBuildingUnitPrice} onChange={(e) => updateCost('mainBuildingUnitPrice', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                    </div>
                  </td>
                  <td className="px-12 py-4 text-right font-bold">{totals.mainConstructionTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16 font-bold">Custo das Construções Anexas</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{totals.annexBuildingsSum.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-[10px] font-black text-slate-400">R$/m²:</span>
                      <input type="number" step="any" value={unitCosts.annexBuildingUnitPrice} onChange={(e) => updateCost('annexBuildingUnitPrice', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                    </div>
                  </td>
                  <td className="px-12 py-4 text-right font-bold">{totals.annexConstructionTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Pavimentação externa</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{params.pavingArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-[10px] font-black text-slate-400">R$/m²:</span>
                      <input type="number" step="any" value={unitCosts.externalPavingUnitPrice} onChange={(e) => updateCost('externalPavingUnitPrice', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                    </div>
                  </td>
                  <td className="px-12 py-4 text-right font-bold">{totals.pavingTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Instalações Externas</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{params.pavingArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center"><input type="number" step="any" value={unitCosts.externalInstallationsUnitPrice} onChange={(e) => updateCost('externalInstallationsUnitPrice', e.target.value)} className="w-24 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" /></td>
                  <td className="px-12 py-4 text-right font-bold">{totals.installationsTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                  <td className="px-12 py-4 text-xs text-slate-600 pl-16">Custo de projetos</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">{totals.totalBuiltArea.toLocaleString('pt-BR')} m²</td>
                  <td className="px-12 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-[10px] font-black text-slate-400">R$/m²:</span>
                      <input type="number" step="any" value={unitCosts.projectsUnitPrice} onChange={(e) => updateCost('projectsUnitPrice', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                    </div>
                  </td>
                  <td className="px-12 py-4 text-right font-bold">{totals.projectsTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td className="px-12 py-4 text-xs font-black text-slate-800 uppercase tracking-widest pl-16">TOTAL PRELIMINAR DE OBRAS CIVIS</td>
                  <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                  <td className="px-12 py-4 text-center">-</td>
                  <td className="px-12 py-4 text-right font-black text-slate-900">R$ {totals.civilPreliminar.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                   <td className="px-12 py-4 text-xs font-black text-blue-600 uppercase tracking-widest pl-16">TAXA DE ADM. DE OBRA (%)</td>
                   <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                   <td className="px-12 py-4 text-center">
                     <div className="flex items-center justify-center gap-1">
                       <input type="number" step="0.01" value={unitCosts.constructionAdminRate} onChange={(e) => updateCost('constructionAdminRate', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                       <span className="text-[10px] font-bold text-slate-400">%</span>
                     </div>
                   </td>
                   <td className="px-12 py-4 text-right font-bold text-slate-900">R$ {totals.civilAdminValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr>
                   <td className="px-12 py-4 text-xs font-black text-indigo-600 uppercase tracking-widest pl-16">CUSTO INDIRETO DE CONSTRUÇÃO (%)</td>
                   <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                   <td className="px-12 py-4 text-center">
                     <div className="flex items-center justify-center gap-1">
                       <input type="number" step="0.01" value={unitCosts.constructionIndirectRate} onChange={(e) => updateCost('constructionIndirectRate', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                       <span className="text-[10px] font-bold text-slate-400">%</span>
                     </div>
                   </td>
                   <td className="px-12 py-4 text-right font-bold text-slate-900">R$ {totals.civilIndirectValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-slate-900 text-white">
                  <td colSpan={3} className="px-12 py-5 font-black uppercase text-[10px] tracking-widest">Total Venda de Obras Civis</td>
                  <td className="px-12 py-5 text-right font-black text-xl">R$ {totals.civilTotalVenda.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-slate-200 text-slate-800">
                  <td colSpan={3} className="px-12 py-8 font-black uppercase tracking-[0.3em] text-xs">TOTAL INVESTIMENTO FINAL (CAPEX com Gestão)</td>
                  <td className="px-12 py-8 text-right font-black text-3xl tracking-tighter">R$ {totals.totalGlobalCost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-slate-50/50"><td colSpan={4} className="px-12 py-4 text-[10px] font-black text-slate-500 uppercase tracking-widest border-t border-slate-100">IMPOSTOS & ENCARGOS</td></tr>
                <tr>
                   <td className="px-12 py-4 text-xs font-bold text-slate-600 pl-16">
                     IMPOSTOS MUNICIPAIS (%)
                     <p className="text-[8px] font-medium text-slate-400 mt-1 italic uppercase tracking-tighter">* Calculado sobre as Taxas de Administração (Terraplenagem + Obra)</p>
                   </td>
                   <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                   <td className="px-12 py-4 text-center">
                     <div className="flex items-center justify-center gap-1">
                       <input type="number" step="0.01" value={unitCosts.municipalTaxRate} onChange={(e) => updateCost('municipalTaxRate', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                       <span className="text-[10px] font-bold text-slate-400">%</span>
                     </div>
                   </td>
                   <td className="px-12 py-4 text-right font-bold text-slate-700">R$ {totals.municipalTaxValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                   <td className="px-12 py-4 text-xs font-bold text-slate-600 pl-16">
                     IMPOSTOS FEDERAIS (%)
                     <p className="text-[8px] font-medium text-slate-400 mt-1 italic uppercase tracking-tighter">* Calculado sobre os Custos Indiretos (Terraplenagem + Construção)</p>
                   </td>
                   <td className="px-12 py-4 text-center text-xs font-mono">-</td>
                   <td className="px-12 py-4 text-center">
                     <div className="flex items-center justify-center gap-1">
                       <input type="number" step="0.01" value={unitCosts.federalTaxRate} onChange={(e) => updateCost('federalTaxRate', e.target.value)} className="w-20 border border-slate-200 rounded-xl px-2 py-1 text-xs text-center font-bold outline-none" />
                       <span className="text-[10px] font-bold text-slate-400">%</span>
                     </div>
                   </td>
                   <td className="px-12 py-4 text-right font-bold text-slate-700">R$ {totals.federalTaxValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="px-12 py-4 text-xs font-black text-slate-800 uppercase tracking-widest pl-16">TOTAL IMPOSTOS</td>
                  <td className="px-12 py-4 text-right font-black text-slate-900">R$ {totals.totalTaxes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>

                <tr className="bg-blue-900 text-white">
                  <td colSpan={3} className="px-12 py-8 font-black uppercase tracking-[0.3em] text-xs">TOTAL VENDA OBRA</td>
                  <td className="px-12 py-8 text-right font-black text-4xl tracking-tighter">R$ {totals.totalVendaObra.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. RESULTADOS VGV & ROI */}
        <section className="bg-slate-900 rounded-[40px] shadow-2xl p-12 text-white overflow-hidden relative mb-12">
           <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] rounded-full"></div>
           <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
              
              {/* COLUNA 1: PERFORMANCE COMERCIAL */}
              <div className="bg-white/5 p-8 rounded-3xl border border-white/10 flex flex-col space-y-6">
                 <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 mb-2 italic">Performance Comercial</p>
                 <div className="space-y-6">
                    <div>
                       <p className="text-[12px] font-black text-blue-200 mb-2 uppercase">VGV Bruto (Total Venda Obra)</p>
                       <p className="text-3xl font-black tracking-tighter">R$ {totals.vgvBruto.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</p>
                    </div>
                    <div className="border-t border-white/10 pt-4 space-y-4">
                       <div>
                          <p className="text-[8px] font-black uppercase text-slate-500 mb-2 tracking-widest">Aluguel R$/m²</p>
                          <input type="number" step="any" value={unitCosts.rentalPricePerM2} onChange={(e) => updateCost('rentalPricePerM2', e.target.value)} className="w-full bg-white/10 border-none text-xl font-black rounded px-3 py-2 outline-none" />
                       </div>
                       
                       <div className="pt-2">
                          <p className="text-[8px] font-black uppercase text-blue-400 mb-1 tracking-widest">Custo Aluguel Mensal</p>
                          <p className="text-xl font-black text-white">R$ {totals.actualMonthlyRental.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                       </div>

                       <div>
                          <p className="text-[8px] font-black uppercase text-blue-400 mb-1 tracking-widest">Custo Aluguel Anual</p>
                          <p className="text-xl font-black text-white">R$ {totals.annualRentalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                       </div>
                    </div>
                 </div>
              </div>

              {/* COLUNA 2: RETORNO ALUGUEL & VALOR VENDA/m2 */}
              <div className="flex flex-col gap-8">
                 {/* Box: Retorno Aluguel */}
                 <div className="bg-indigo-600/20 p-8 rounded-[32px] border border-indigo-400/20 flex flex-col justify-between">
                    <div>
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-6 italic">RETORNO ALUGUEL</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                           <p className="text-[8px] font-black uppercase text-indigo-300/50 mb-1 tracking-widest">Mensal</p>
                           <p className="text-3xl font-black tracking-tighter text-indigo-400">{totals.monthlyReturnPercentVGV.toFixed(2)}%</p>
                        </div>
                        <div>
                           <p className="text-[8px] font-black uppercase text-indigo-300/50 mb-1 tracking-widest">Anual</p>
                           <p className="text-3xl font-black tracking-tighter text-indigo-400">{totals.annualReturnPercentVGV.toFixed(2)}%</p>
                        </div>
                      </div>
                    </div>
                    <p className="text-[9px] opacity-40 mt-6 italic">Cálculo baseado no VGV Bruto (Total Venda Obra)</p>
                 </div>
                 
                 {/* Box: Valor Venda/m2 */}
                 <div className="bg-slate-800 p-8 rounded-[32px] border border-slate-700 flex flex-col justify-center">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4 italic">VALOR VENDA / m²</h4>
                    <p className="text-4xl font-black text-white tracking-tighter">R$ {totals.valorVendaM2.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    <p className="text-[8px] opacity-40 mt-3 uppercase tracking-widest">Base: CAPEX / Área Edificações Principais</p>
                 </div>
              </div>

              {/* COLUNA 3: SIMULAÇÃO COM DEPRECIAÇÃO */}
              <div className="bg-red-900/10 p-8 rounded-[40px] border border-red-500/10 flex flex-col space-y-6">
                 <div className="flex justify-between items-center">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-red-400 italic">Simulação com Depreciação</h4>
                    <div className="flex items-center gap-2">
                       <span className="text-[9px] font-bold text-slate-500">FATOR %</span>
                       <input 
                          type="number" 
                          step="any"
                          value={unitCosts.depreciationRate} 
                          onChange={(e) => updateCost('depreciationRate', e.target.value)} 
                          className="w-24 bg-white/10 border border-white/20 rounded-lg px-2 py-1.5 text-sm text-center font-black text-red-400 focus:bg-white/20 focus:border-red-500 outline-none transition-all cursor-text ring-1 ring-white/5"
                       />
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div>
                       <p className="text-[8px] font-black uppercase text-red-400/60 mb-1 tracking-widest">Total Venda Depreciação</p>
                       <p className="text-2xl font-black text-white">R$ {totals.totalVendaDepreciacao.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</p>
                    </div>
                    <div>
                       <p className="text-[8px] font-black uppercase text-red-400/60 mb-1 tracking-widest">Valor Depreciado / m²</p>
                       <p className="text-2xl font-black text-white">R$ {totals.valorDepreciadoM2.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/5">
                       <div>
                          <p className="text-[8px] font-black uppercase text-red-400/60 mb-1 tracking-widest">Retorno Mensal Depr.</p>
                          <p className="text-xl font-black text-red-400">{totals.retornoMensalDepreciado.toFixed(2)}%</p>
                       </div>
                       <div>
                          <p className="text-[8px] font-black uppercase text-red-400/60 mb-1 tracking-widest">Retorno Anual Depr.</p>
                          <p className="text-xl font-black text-red-400">{totals.retornoAnualDepreciado.toFixed(2)}%</p>
                       </div>
                    </div>
                 </div>
                 <p className="text-[9px] opacity-30 mt-auto italic">Simulação de valor remanescente baseada no fator percentual editável.</p>
              </div>

           </div>
        </section>

        {/* Footer Save Button */}
        <div className="flex flex-col items-center justify-center gap-4 py-12 border-t border-slate-200 bg-white rounded-[40px] shadow-sm mb-20">
           <p className="text-xs font-medium text-slate-400 italic uppercase tracking-widest">Finalizar Estudo de Viabilidade Financeira</p>
           <div className="flex items-center gap-6">
             <button 
                onClick={handleManualSave}
                className="bg-blue-600 text-white px-16 py-5 rounded-[24px] font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-500/30 hover:bg-blue-700 transition-all flex items-center gap-4"
              >
                <Icons.Sync /> Salvar Estudo de Viabilidade
              </button>
              {showSaveConfirm && (
                <div className="flex items-center gap-2 text-green-600 font-black text-xs animate-in fade-in zoom-in">
                  <span className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">✓</span>
                  DADOS GRAVADOS COM SUCESSO
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default FinancialFeasibility;
