
import React, { useState, useEffect, useMemo } from 'react';
import { analyzeUrbanLaws } from '../services/geminiService';
import { Icons } from '../constants';
import { AreaData } from '../types';

interface UrbanParams {
  zoning: string; zoningRef: string;
  macroZoning: string; macroZoningRef: string;
  caBasic: number; caBasicRef: string;
  caMax: number; caMaxRef: string;
  occupancyRate: number; occupancyRateRef: string;
  frontSetback: number; frontSetbackRef: string;
  sideSetback: number; sideSetbackRef: string;
  backSetback: number; backSetbackRef: string;
  sidewalkWidth: number; sidewalkWidthRef: string;
  heightLimit: number; heightLimitRef: string;
  permeableArea: number; permeableAreaRef: string;
  isRoadCorridor: string; isRoadCorridorRef: string;
  roadType: string; roadTypeRef: string;
  expresswayInfluence: string; expresswayInfluenceRef: string;
  specialInterestProgram: string; specialInterestProgramRef: string;
  onerousGrantUse: string; onerousGrantUseRef: string;
  onerousGrantConstruction: string; onerousGrantConstructionRef: string;
  iccapIndex: string; iccapIndexRef: string;
  permittedActivitiesCNAE: string; permittedActivitiesCNAERef: string;
  nuisanceDegree: string; nuisanceDegreeRef: string;
  parkingRequirement: string; parkingRequirementRef: string;
  fullReport: string;
}

interface UrbanAnalysisProps {
  areas: AreaData[];
  selectedAreaId: string;
  onNavigateToViability: () => void;
}

const UrbanAnalysis: React.FC<UrbanAnalysisProps> = ({ areas, selectedAreaId, onNavigateToViability }) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  
  const selectedArea = useMemo(() => {
    return areas.find(a => a.id === selectedAreaId);
  }, [areas, selectedAreaId]);

  const [params, setParams] = useState<UrbanParams>({
    zoning: 'ZM - Zona Mista', zoningRef: 'Lei Complementar 349/2022, Art. 12',
    macroZoning: 'Zona de Adensamento Primário', macroZoningRef: 'Plano Diretor Estratégico, Art. 5º',
    caBasic: 1.0, caBasicRef: 'Lei de Uso do Solo, Art. 45, §1º',
    caMax: 4.0, caMaxRef: 'Lei de Uso do Solo, Art. 45, §2º',
    occupancyRate: 70, occupancyRateRef: 'Lei de Uso do Solo, Anexo II',
    frontSetback: 5, frontSetbackRef: 'Código de Obras, Cap. IV, Art. 22',
    sideSetback: 3, sideSetbackRef: 'Código de Obras, Cap. IV, Art. 23',
    backSetback: 3, backSetbackRef: 'Código de Obras, Cap. IV, Art. 24',
    sidewalkWidth: 3, sidewalkWidthRef: 'Lei de Calçadas, Art. 3º',
    heightLimit: 45, heightLimitRef: 'Plano Diretor, Limitação Aeroportuária',
    permeableArea: 15, permeableAreaRef: 'Código Ambiental, Art. 88',
    isRoadCorridor: 'Sim', isRoadCorridorRef: 'Mapa de Sistema Viário, Eixo A',
    roadType: 'Via Coletora', roadTypeRef: 'Hierarquia Viária, Tabela 1',
    expresswayInfluence: 'Não', expresswayInfluenceRef: 'Mapa de Restrições Ambientais',
    specialInterestProgram: 'Não aplicável', specialInterestProgramRef: 'N/A',
    onerousGrantUse: 'Sim, passível', onerousGrantUseRef: 'Lei de Outorga, Art. 15',
    onerousGrantConstruction: 'Sim, passível', onerousGrantConstructionRef: 'Lei de Outorga, Art. 16',
    iccapIndex: '0.15', iccapIndexRef: 'Decreto Municipal 1.200/2021',
    permittedActivitiesCNAE: 'Comércio, Serviços, Logística Leve', permittedActivitiesCNAERef: 'Tabela de Usos, CNAE Grupos 46, 47',
    nuisanceDegree: 'Grau 2', nuisanceDegreeRef: 'Lei de Silêncio e Incomodidade',
    parkingRequirement: '1 vaga / 50m²', parkingRequirementRef: 'Código de Obras, Tabela V',
    fullReport: 'Aguardando seleção de área...'
  });

  useEffect(() => {
    if (selectedArea) {
      const cached = localStorage.getItem(`geoviabilidade_urban_analysis_${selectedArea.id}`);
      if (cached) {
        setParams(JSON.parse(cached));
      } else {
        fetchUrbanData();
      }
    }
  }, [selectedAreaId]);

  const fetchUrbanData = async () => {
    if (!selectedArea) return;
    
    setLoading(true);
    // Usa o endereço preciso (location) para uma consulta de IA muito mais assertiva
    const location = selectedArea.location || selectedArea.surroundingsContext || selectedArea.name;
    const city = "Consulta Dinâmica"; 

    const data = await analyzeUrbanLaws(location, city);
    if (data) {
      setParams(data);
      localStorage.setItem(`geoviabilidade_urban_analysis_${selectedArea.id}`, JSON.stringify(data));
    }
    setLoading(false);
  };

  const handleManualSave = () => {
    if (selectedArea) {
      localStorage.setItem(`geoviabilidade_urban_analysis_${selectedArea.id}`, JSON.stringify(params));
      setShowSaveConfirm(true);
      setTimeout(() => setShowSaveConfirm(false), 3000);
    }
  };

  const handleParamChange = (field: keyof UrbanParams, value: string | number) => {
    setParams(prev => ({ ...prev, [field]: value }));
  };

  const urbanFields = [
    { label: 'Zoneamento Municipal', field: 'zoning', type: 'text' },
    { label: 'Macrozoneamento', field: 'macroZoning', type: 'text' },
    { label: 'C.A. Básico', field: 'caBasic', type: 'number' },
    { label: 'C.A. Máximo', field: 'caMax', type: 'number' },
    { label: 'Taxa de Ocupação (%)', field: 'occupancyRate', type: 'number' },
    { label: 'Área Permeável (%)', field: 'permeableArea', type: 'number' },
    { label: 'Recuo Frontal (m)', field: 'frontSetback', type: 'number' },
    { label: 'Recuo Lateral (m)', field: 'sideSetback', type: 'number' },
    { label: 'Recuo de Fundo (m)', field: 'backSetback', type: 'number' },
    { label: 'Largura Calçada (m)', field: 'sidewalkWidth', type: 'number' },
    { label: 'Corredor Viário', field: 'isRoadCorridor', type: 'text' },
    { label: 'Tipo de Via', field: 'roadType', type: 'text' },
    { label: 'Influência Vias Expressas', field: 'expresswayInfluence', type: 'text' },
    { label: 'Programa de Interesse Especial', field: 'specialInterestProgram', type: 'text' },
    { label: 'Outorga Onerosa Alteração Uso', field: 'onerousGrantUse', type: 'text' },
    { label: 'Outorga Onerosa para Construir', field: 'onerousGrantConstruction', type: 'text' },
    { label: 'ICCAP (Águas Pluviais)', field: 'iccapIndex', type: 'text' },
    { label: 'Grau de Incomodidade', field: 'nuisanceDegree', type: 'text' },
    { label: 'Vagas Requeridas / m²', field: 'parkingRequirement', type: 'text' },
    { label: 'CNAEs / Atividades Permitidas', field: 'permittedActivitiesCNAE', type: 'text' },
  ];

  if (!selectedArea) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50">
        <div className="bg-white p-12 rounded-[40px] shadow-2xl border border-slate-200 max-w-lg text-center animate-in fade-in zoom-in duration-300">
           <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-3xl flex items-center justify-center mx-auto mb-8">
              <Icons.Layers />
           </div>
           <h2 className="text-2xl font-black text-slate-900 mb-4 tracking-tight uppercase">Nenhuma Área Selecionada</h2>
           <p className="text-slate-500 mb-8 leading-relaxed">Para realizar a análise urbanística e legal sincronizada com o Plano Diretor, selecione primeiro uma área no módulo de <b>Estudo de Viabilidade</b>.</p>
           <button 
            onClick={onNavigateToViability}
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20"
           >
              IR PARA ESTUDO DE VIABILIDADE
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 h-full overflow-y-auto bg-slate-50">
      <div className="max-w-7xl mx-auto pb-20">
        <header className="flex justify-between items-end mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <span className="bg-blue-600 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/20">Análise Multi-Legislativa</span>
               <span className="text-slate-400 text-xs font-bold uppercase tracking-widest">{selectedArea.id} — {selectedArea.name} ({selectedArea.location})</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">Análise Urbanística & Legal</h2>
            <p className="text-slate-500 text-sm font-medium italic">Sincronização com legislações Estaduais, Municipais e de Bairro via Gemini IA.</p>
          </div>
          <button 
            onClick={fetchUrbanData}
            disabled={loading}
            className="bg-white border border-slate-200 text-slate-700 px-6 py-3 rounded-2xl text-[10px] font-black tracking-widest uppercase hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            <div className={loading ? 'animate-spin' : ''}><Icons.Sync /></div>
            RECALCULAR VIA IA (Plano Diretor {new Date().getFullYear()})
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16">
          <div className="lg:col-span-7 space-y-8">
            <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-10 py-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-blue-600 tracking-widest flex items-center gap-2">
                  <Icons.Map /> Planta Georreferenciada Esquemática
                </h3>
                <span className="text-[9px] font-bold text-slate-400">ESCALA DINÂMICA</span>
              </div>
              
              <div className="p-10">
                <div className="relative aspect-video bg-slate-100 rounded-[32px] border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shadow-inner">
                  <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 0.5px, transparent 0.5px)', backgroundSize: '20px 20px' }}></div>
                  <div className="relative w-4/5 h-4/5 flex items-center justify-center">
                    <div className="absolute inset-0 border-[3px] border-slate-400 bg-white/50 shadow-2xl flex items-center justify-center">
                      <div 
                        className="absolute border-2 border-dashed border-red-300 bg-red-50/20"
                        style={{
                          top: `${params.frontSetback * 2}px`,
                          bottom: `${params.backSetback * 2}px`,
                          left: `${params.sideSetback * 2}px`,
                          right: `${params.sideSetback * 2}px`
                        }}
                      >
                        <div className="absolute top-4 left-4 right-4 bottom-4 bg-blue-600/20 border-2 border-blue-500 flex items-center justify-center">
                           <span className="text-[10px] font-black text-blue-600 uppercase tracking-tighter">Área de Projeção</span>
                        </div>
                      </div>
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-black text-slate-400 italic">Identificação: {selectedArea.name}</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6 mt-10">
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Área Total do Lote</p>
                    <p className="text-xl font-black text-slate-900">{selectedArea.sizeM2.toLocaleString('pt-BR')} m²</p>
                  </div>
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Recuo Frontal</p>
                    <p className="text-xl font-black text-red-500">{params.frontSetback}m</p>
                  </div>
                  <div className="bg-slate-50 p-5 rounded-3xl border border-slate-100">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">C.A. Máximo</p>
                    <p className="text-xl font-black text-blue-600">{params.caMax}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-10 py-6 border-b border-slate-100 bg-slate-900 flex justify-between items-center">
                <h3 className="text-[10px] font-black uppercase text-white tracking-[0.2em] flex items-center gap-2">
                  <Icons.Calculator /> Parâmetros Urbanísticos Sintetizados
                </h3>
                <div className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-[8px] font-black uppercase tracking-widest animate-pulse">
                  Legislativo: {selectedArea.location?.split(',')[0] || 'Ativo'}
                </div>
              </div>
              
              <div className="p-0">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[9px] uppercase font-black text-slate-400 tracking-widest border-b border-slate-100">
                      <th className="px-10 py-4">Parâmetro & Referência Legal</th>
                      <th className="px-10 py-4 text-right">Valor Ajustado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {urbanFields.map((item) => (
                      <tr key={item.field} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-10 py-4 align-top">
                          <div className="text-xs font-bold text-slate-700 mb-1">{item.label}</div>
                          <input 
                            type="text" 
                            placeholder="Ref: Nome da Lei, Nº, Artigo, Parágrafo..."
                            value={params[`${item.field}Ref` as keyof UrbanParams] as string} 
                            onChange={(e) => handleParamChange(`${item.field}Ref` as keyof UrbanParams, e.target.value)}
                            className="w-full bg-transparent border-none p-0 text-[10px] font-medium text-slate-400 focus:text-blue-500 focus:ring-0 outline-none italic placeholder:text-slate-300"
                          />
                        </td>
                        <td className="px-10 py-4 text-right align-top">
                          <input 
                            type={item.type} 
                            value={params[item.field as keyof UrbanParams] as any} 
                            onChange={(e) => handleParamChange(item.field as keyof UrbanParams, item.type === 'number' ? parseFloat(e.target.value) : e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-right text-xs font-black focus:ring-4 focus:ring-blue-500/10 outline-none"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <div className="lg:col-span-5 space-y-8">
            <section className="bg-white rounded-[40px] shadow-sm border border-slate-200 h-full flex flex-col overflow-hidden sticky top-8">
               <div className="px-10 py-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                  <h3 className="text-[10px] font-black uppercase text-slate-600 tracking-widest">Relatório Técnico Gemini IA (Nível: Bairro)</h3>
                  <button className="text-blue-600 hover:text-blue-800 transition-colors"><Icons.Download /></button>
               </div>
               <div className="p-10 flex-1 overflow-y-auto custom-scrollbar max-h-[80vh]">
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                      <div className="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin mb-6"></div>
                      <p className="text-slate-400 text-xs font-black uppercase tracking-widest">Consultando Bases Legais Locais...</p>
                      <p className="text-slate-400 text-[9px] mt-2 italic px-8">Aguarde, analisando Plano Diretor para {selectedArea.location || selectedArea.name}...</p>
                    </div>
                  ) : (
                    <div className="prose prose-slate prose-sm max-w-none">
                      <div className="whitespace-pre-wrap text-slate-700 text-sm leading-relaxed">
                        {params.fullReport}
                      </div>
                    </div>
                  )}
               </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UrbanAnalysis;
