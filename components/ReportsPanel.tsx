
import React, { useMemo, useState } from 'react';
import { Icons } from '../constants';
import { AreaData } from '../types';

interface ReportsPanelProps {
  areas: AreaData[];
  selectedAreaId: string;
}

const ReportsPanel: React.FC<ReportsPanelProps> = ({ areas, selectedAreaId }) => {
  const selectedArea = useMemo(() => areas.find(a => a.id === selectedAreaId), [areas, selectedAreaId]);
  const [isEditMode, setIsEditMode] = useState(true);

  // Controle de visibilidade das seções (Páginas do PDF)
  const [visibleSections, setVisibleSections] = useState({
    cover: true,
    locationMaps: true,
    areaDetails: true,
    urbanGuidelines: true,
    considerations: true,
    feasibilityTables: true,
  });

  // Dados consolidados dos outros módulos
  const financialData = useMemo(() => {
    const paramsStr = localStorage.getItem('geoviabilidade_fin_params');
    const unitCostsStr = localStorage.getItem('geoviabilidade_fin_unit_costs');
    const mainBuildingsStr = localStorage.getItem('geoviabilidade_fin_main_buildings');
    if (!paramsStr || !unitCostsStr) return null;
    return {
      params: JSON.parse(paramsStr),
      unitCosts: JSON.parse(unitCostsStr),
      mainBuildings: JSON.parse(mainBuildingsStr || '[]')
    };
  }, [selectedAreaId]);

  const urbanData = useMemo(() => {
    if (!selectedAreaId) return null;
    const data = localStorage.getItem(`geoviabilidade_urban_analysis_${selectedAreaId}`);
    return data ? JSON.parse(data) : null;
  }, [selectedAreaId]);

  const toggleSection = (section: keyof typeof visibleSections) => {
    setVisibleSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handlePrint = () => {
    const originalMode = isEditMode;
    setIsEditMode(false);
    setTimeout(() => {
      window.print();
      setIsEditMode(originalMode);
    }, 100);
  };

  if (!selectedArea) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-slate-50 p-12 text-center">
        <div className="w-24 h-24 bg-slate-200 text-slate-400 rounded-[32px] flex items-center justify-center mb-8 shadow-inner">
          <Icons.FileText />
        </div>
        <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Relatório de Ativo Indisponível</h2>
        <p className="text-slate-500 max-w-sm mt-3 font-medium">Selecione uma área no Catálogo ou Estudo de Viabilidade para gerar o relatório profissional padrão Âncora Engenharia.</p>
      </div>
    );
  }

  const currentDate = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const reportCode = `01${selectedArea.id.replace('A-', '')}${new Date().getFullYear().toString().slice(-2)}`;

  return (
    <div className="h-full flex flex-col bg-slate-100 overflow-hidden">
      {/* Barra de Ferramentas (Customização e Exportação) */}
      <header className="p-4 bg-white border-b border-slate-200 flex flex-col lg:flex-row justify-between items-center print:hidden shadow-sm z-30 gap-4">
        <div className="flex flex-col">
          <h2 className="text-sm font-black text-slate-900 uppercase tracking-tight">Painel de Configuração do Relatório</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            {[
              { id: 'cover', label: 'Capa' },
              { id: 'locationMaps', label: 'Mapas' },
              { id: 'areaDetails', label: 'Dados Área' },
              { id: 'urbanGuidelines', label: 'Urbanismo' },
              { id: 'considerations', label: 'Considerações' },
              { id: 'feasibilityTables', label: 'Quadros Resumo' },
            ].map((item) => (
              <button 
                key={item.id}
                onClick={() => toggleSection(item.id as keyof typeof visibleSections)}
                className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${
                  visibleSections[item.id as keyof typeof visibleSections] 
                  ? 'bg-slate-900 border-slate-900 text-white shadow-md' 
                  : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        
        <div className="flex gap-2">
          <button onClick={() => setIsEditMode(!isEditMode)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${isEditMode ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white text-slate-400'}`}>
            <Icons.Edit /> {isEditMode ? 'MODO EDIÇÃO: ATIVO' : 'MODO VISUALIZAÇÃO'}
          </button>
          <button onClick={() => {}} className="bg-green-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-500/10">.XLSX</button>
          <button onClick={() => {}} className="bg-blue-700 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-500/10">.DOC</button>
          <button onClick={handlePrint} className="bg-slate-900 text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-slate-900/10 flex items-center gap-2">
            <Icons.FileText /> PDF / IMPRIMIR
          </button>
        </div>
      </header>

      {/* Preview do Relatório - Seguindo Estética do PDF Âncora */}
      <div className="flex-1 overflow-y-auto p-12 bg-slate-200/50 print:bg-white print:p-0 custom-scrollbar">
        <div className="max-w-[210mm] mx-auto space-y-10 print:space-y-0 print:max-w-none">
          
          {/* PÁGINA 1: CAPA */}
          {visibleSections.cover && (
            <div className="relative bg-white shadow-2xl min-h-[297mm] w-full print:shadow-none print:m-0 print:break-after-page overflow-hidden flex flex-col">
              <div className="absolute top-0 right-0 w-[45%] h-full bg-[#1e4b8a] z-0" style={{ clipPath: 'polygon(35% 0, 100% 0, 100% 100%, 0% 100%)' }}></div>
              <div className="relative z-10 p-20 flex-1 flex flex-col">
                <div className="mt-32 max-w-[50%]">
                  <h1 contentEditable={isEditMode} suppressContentEditableWarning className="text-5xl font-black text-slate-900 tracking-tighter uppercase leading-tight outline-none mb-6">
                    {selectedArea.name}
                  </h1>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="text-2xl font-medium text-slate-400 uppercase outline-none mb-2">Análise Preliminar</p>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="text-2xl font-medium text-slate-400 uppercase outline-none">Estudo de Potencial Ocupação</p>
                  <div className="h-1.5 w-full bg-slate-200 mt-10 mb-6"></div>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="text-xl font-bold text-slate-400 capitalize outline-none">{currentDate}</p>
                </div>
                
                <div className="absolute top-20 right-16 flex flex-col items-center">
                  <div className="text-white font-black text-4xl tracking-tighter flex flex-col items-center border-t-8 border-white pt-2">
                    <span className="text-5xl">ÂNCORA</span>
                    <span className="text-[10px] tracking-[0.5em] font-light uppercase mt-1">ENGENHARIA</span>
                  </div>
                </div>

                <div className="mt-auto mb-20 w-[92%] h-[420px] shadow-2xl relative overflow-hidden">
                  <img src="https://picsum.photos/id/111/1200/800" className="w-full h-full object-cover grayscale contrast-125" alt="Area Preview" />
                  <div className="absolute inset-0 bg-[#1e4b8a]/10 pointer-events-none"></div>
                </div>
              </div>
              <div className="h-6 w-full bg-[#1e4b8a]"></div>
            </div>
          )}

          {/* PÁGINA 2: ANÁLISE PRELIMINAR - MAPAS */}
          {visibleSections.locationMaps && (
            <div className="relative bg-white shadow-2xl min-h-[297mm] w-full p-16 print:shadow-none print:m-0 print:break-after-page flex flex-col">
              <div className="flex justify-between items-center border-b border-slate-200 pb-6 mb-10">
                <div className="flex items-center gap-3">
                  <div className="text-[#1e4b8a] font-black text-lg tracking-tighter">ÂNCORA<br/><span className="text-[5px] tracking-[0.4em] font-light">ENGENHARIA</span></div>
                  <div className="h-8 w-px bg-slate-200"></div>
                  <div className="flex items-center gap-1 text-[7px] font-black text-slate-400">DESDE <div className="w-6 h-6 border border-slate-200 rounded-full flex items-center justify-center">1993</div></div>
                </div>
                <div className="text-right">
                  <p className="text-[8px] font-black text-[#1e4b8a] uppercase tracking-widest">ANÁLISE PRELIMINAR – {selectedArea.name} – {reportCode}</p>
                </div>
              </div>

              <h2 contentEditable={isEditMode} suppressContentEditableWarning className="text-2xl font-black text-slate-900 mb-8 outline-none">Análise Preliminar – Estudo de Potencial Ocupação</h2>
              
              <div className="space-y-8 flex-1">
                <div className="w-full h-[380px] bg-slate-100 rounded-lg overflow-hidden border border-slate-200 shadow-inner">
                  <img src="https://picsum.photos/id/123/1000/600" className="w-full h-full object-cover opacity-80" alt="Context Map" />
                </div>
                <div className="w-full h-[380px] bg-slate-100 rounded-lg overflow-hidden border border-slate-200 shadow-inner">
                  <img src="https://picsum.photos/id/112/1000/600" className="w-full h-full object-cover grayscale contrast-125" alt="Local Zoom" />
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-[7px] font-bold text-slate-400 uppercase tracking-widest">
                <span>Rua Alexandre Dumas, 1610 | Chácara St. Antônio | São Paulo - SP | CEP: 04717-004 | www.ancoraengenharia.com.br</span>
                <span>PÁGINA 1</span>
              </div>
            </div>
          )}

          {/* PÁGINA 3: DADOS DA ÁREA */}
          {visibleSections.areaDetails && (
            <div className="relative bg-white shadow-2xl min-h-[297mm] w-full p-16 print:shadow-none print:m-0 print:break-after-page flex flex-col">
              <div className="flex justify-between items-center border-b border-slate-200 pb-6 mb-10 text-[8px] font-black text-slate-400">
                <span className="uppercase tracking-widest">ÂNCORA ENGENHARIA</span>
                <span className="uppercase tracking-widest">DADOS DA ÁREA – {reportCode}</span>
              </div>

              <h2 contentEditable={isEditMode} suppressContentEditableWarning className="text-3xl font-black text-slate-900 mb-10 outline-none">Dados da Área:</h2>
              
              <div className="space-y-4 text-sm font-medium text-slate-700 mb-12">
                <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Matrícula nº 112.145 / Registro de Imóveis 1ª Circ. / Registro Anterior: Transcrição nº 61.263</p>
                <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Inscrição Municipal: 201.012.2254.0000</p>
                <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Endereço: Rua 90, Qd.F44, Setor Sul</p>
                
                <div className="pt-6 space-y-2">
                  <div className="flex justify-between w-80 border-b border-slate-100 pb-2">
                    <span>Área Principal:</span>
                    <span className="font-black">{selectedArea.sizeM2.toLocaleString('pt-BR')}m²</span>
                  </div>
                  <div className="flex justify-between w-80 border-b border-slate-100 pb-2">
                    <span>Lotes Adicionais:</span>
                    <span className="font-black">1.049,50m²</span>
                  </div>
                  <div className="flex justify-between w-80 pt-2 text-lg">
                    <span className="font-black uppercase text-xs">Área Total:</span>
                    <span className="font-black">{(selectedArea.sizeM2 + 1049.5).toLocaleString('pt-BR')}m²</span>
                  </div>
                </div>
              </div>

              <div className="flex-1 w-full bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden relative shadow-inner">
                <img src="https://picsum.photos/id/111/1200/1200" className="w-full h-full object-cover opacity-60" alt="Plant View" />
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/90 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-200 shadow-xl">
                  Mancha de Área Adensável – Plano Diretor 2022
                </div>
              </div>

              <div className="mt-8 text-[7px] font-bold text-slate-400 text-center uppercase tracking-widest">PÁGINA 2 | WWW.ANCORAENGENHARIA.COM.BR</div>
            </div>
          )}

          {/* PÁGINA 4: DIRETRIZES PRÉVIAS / URBANISMO */}
          {visibleSections.urbanGuidelines && (
            <div className="relative bg-white shadow-2xl min-h-[297mm] w-full p-16 print:shadow-none print:m-0 print:break-after-page flex flex-col">
              <div className="border-b-4 border-[#1e4b8a] pb-6 mb-10">
                <h2 contentEditable={isEditMode} suppressContentEditableWarning className="text-3xl font-black text-slate-900 outline-none uppercase tracking-tighter">Diretrizes Prévias:</h2>
              </div>

              <div className="space-y-12 mb-10">
                <p contentEditable={isEditMode} suppressContentEditableWarning className="text-base font-black text-slate-800 outline-none uppercase tracking-tight">
                  Plano Diretor 2022 - LEI COMPLEMENTAR Nº 349, DE 04 DE MARÇO DE 2022
                </p>

                <div className="grid grid-cols-1 gap-8 text-xl font-medium text-slate-700 pl-4 border-l-4 border-blue-600">
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Área definida no Mapa como <span className="font-black">ÁREA ADENSÁVEL</span></p>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Coef. Aprov. Máximo = <span className="font-black">{urbanData?.caMax || '6,0'}</span></p>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Área Permeável: <span className="font-black">{urbanData?.permeableArea || '15'}%</span></p>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Altura: <span className="font-black">{urbanData?.heightLimit || 'sem limite'}</span></p>
                </div>
              </div>

              <div className="flex-1 w-full bg-slate-50 border border-slate-200 rounded-3xl overflow-hidden relative shadow-inner">
                <img src="https://picsum.photos/id/114/1000/1000" className="w-full h-full object-cover grayscale contrast-125 opacity-40" alt="Urban guidelines" />
              </div>

              <div className="mt-8 text-[7px] font-bold text-slate-400 text-right uppercase tracking-widest">PÁGINA 3 • ÂNCORA ENGENHARIA</div>
            </div>
          )}

          {/* PÁGINA 5: CONSIDERAÇÕES E SIMULAÇÕES */}
          {visibleSections.considerations && (
            <div className="relative bg-white shadow-2xl min-h-[297mm] w-full p-16 print:shadow-none print:m-0 print:break-after-page flex flex-col">
              <div className="border-b-4 border-[#1e4b8a] pb-6 mb-10">
                <h2 contentEditable={isEditMode} suppressContentEditableWarning className="text-3xl font-black text-slate-900 outline-none uppercase tracking-tighter">Considerações:</h2>
              </div>
              
              <div className="space-y-10 text-xs text-justify text-slate-600 leading-relaxed overflow-y-auto">
                <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">
                  Considerando que o imóvel ainda não dispõe de um documento oficial do município com os parâmetros de Uso do Solo vigentes, e também devido às peculiaridades da área, relativas ao seu tamanho, localização, histórico e recém mudança de zoneamento, alguns aspectos técnicos precisam ser viabilizados e também validados junto aos órgãos públicos...
                </p>
                <div className="space-y-4">
                  <h4 contentEditable={isEditMode} suppressContentEditableWarning className="font-black text-slate-900 uppercase tracking-widest outline-none">ACESSOS / IMPACTO DE TRÂNSITO E VIZINHANÇA</h4>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Para a viabilidade da implantação de um empreendimento de grande porte na área, faz-se necessária uma melhor qualificação do acesso, que hoje se dá apenas através de 2 lotes pequenos e separados...</p>
                </div>
                <div className="space-y-4">
                  <h4 contentEditable={isEditMode} suppressContentEditableWarning className="font-black text-slate-900 uppercase tracking-widest outline-none">USO DO SOLO / MEIO AMBIENTE / PATRIMÔNIO / AVTOs</h4>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">Por tratar-se de uma grande área inserida no centro da cidade, em um bairro histórico que possui na sua maior totalidade restrições de ocupação relacionadas à controle de altura...</p>
                </div>
              </div>

              <div className="mt-20 border-t-2 border-slate-900 pt-10">
                <h3 contentEditable={isEditMode} suppressContentEditableWarning className="text-2xl font-black text-slate-900 mb-6 uppercase tracking-tighter outline-none">Estudos e Simulações de Potencial:</h3>
                <div className="space-y-4 text-[10px] font-bold text-slate-700">
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none tracking-tight">Opção 1: Uso Residencial / Coef. de Aproveitamento: 6x / Altura: sem restrições.</p>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="outline-none tracking-tight">Opção 4: Uso Comercial / Institucional / Coef. de Aproveitamento: 6,0x / Altura: sem restrições.</p>
                </div>
              </div>

              <div className="mt-auto text-[7px] font-bold text-slate-400 text-center uppercase tracking-widest italic">DIRETORIA TÉCNICA ÂNCORA ENGENHARIA</div>
            </div>
          )}

          {/* PÁGINA 6: QUADROS RESUMO DE VIABILIDADE */}
          {visibleSections.feasibilityTables && (
            <div className="relative bg-white shadow-2xl min-h-[297mm] w-full p-16 print:shadow-none print:m-0 flex flex-col">
              <div className="border-b-4 border-slate-900 pb-6 mb-10">
                <h2 contentEditable={isEditMode} suppressContentEditableWarning className="text-3xl font-black text-slate-900 outline-none uppercase tracking-tighter">Quadros Resumo:</h2>
              </div>

              <div className="space-y-16">
                <div className="overflow-hidden border border-slate-200 rounded-lg">
                  <div className="bg-slate-900 text-white p-3 text-[9px] font-black uppercase tracking-widest text-center italic">ESTUDO DE VIABILIDADE PRELIMINAR - POTENCIAL DE VENDA</div>
                  <table className="w-full text-[9px] text-center border-collapse">
                    <thead className="bg-slate-50 text-slate-500 font-black uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-1">OPÇÃO</th>
                        <th className="py-3 px-1">ÁREA TERRENO</th>
                        <th className="py-3 px-1">C.A.</th>
                        <th className="py-3 px-1">ÁREA ÚTIL</th>
                        <th className="py-3 px-1">QTD PRÉDIOS</th>
                        <th className="py-3 px-1">% PARCERIA</th>
                        <th className="py-3 px-1">VALOR VENDA</th>
                        <th className="py-3 px-1">VGV TOTAL EST.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-bold">
                      <tr contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">
                        <td className="py-3">1</td>
                        <td>{selectedArea.sizeM2.toLocaleString('pt-BR')}</td>
                        <td>{urbanData?.caMax || '6,0'}</td>
                        <td>270.000,00</td>
                        <td>16,00</td>
                        <td>10%</td>
                        <td>R$ 12.500,00</td>
                        <td className="bg-slate-50 font-black">R$ 337.500.000</td>
                      </tr>
                      <tr contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">
                        <td className="py-3">2</td>
                        <td>{selectedArea.sizeM2.toLocaleString('pt-BR')}</td>
                        <td>1,5</td>
                        <td>67.500,00</td>
                        <td>33,00</td>
                        <td>10%</td>
                        <td>R$ 12.500,00</td>
                        <td className="bg-slate-50 font-black">R$ 84.375.000</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="overflow-hidden border border-slate-200 rounded-lg">
                  <div className="bg-[#1e4b8a] text-white p-3 text-[9px] font-black uppercase tracking-widest text-center italic">ESTUDO PARA EMPREENDIMENTO COMERCIAL / LOCAÇÃO</div>
                  <table className="w-full text-[9px] text-center border-collapse">
                    <thead className="bg-slate-50 text-slate-500 font-black uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-1">OPÇÃO</th>
                        <th className="py-3 px-1">ÁREA ÚTIL</th>
                        <th className="py-3 px-1">ÁREA CONSTRUÍDA</th>
                        <th className="py-3 px-1">% (ABL)</th>
                        <th className="py-3 px-1">VALOR LOCAÇÃO</th>
                        <th className="py-3 px-1">LOCAÇÃO MENSAL EST.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-bold">
                      <tr contentEditable={isEditMode} suppressContentEditableWarning className="outline-none">
                        <td className="py-3">4</td>
                        <td>270.000,00</td>
                        <td>324.000,00</td>
                        <td>90%</td>
                        <td>R$ 50,00</td>
                        <td className="bg-slate-50 font-black text-blue-800">R$ 12.150.000</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-32 space-y-24">
                <div className="text-center font-bold text-slate-900 uppercase tracking-widest text-xs" contentEditable={isEditMode} suppressContentEditableWarning>Goiânia, 01 de Abril de 2025.</div>
                <div className="flex flex-col items-center">
                  <div className="w-72 h-px bg-slate-900 mb-4"></div>
                  <p contentEditable={isEditMode} suppressContentEditableWarning className="text-sm font-black text-slate-900 uppercase tracking-[0.3em] outline-none">Âncora Engenharia</p>
                </div>
              </div>

              <div className="mt-auto text-[7px] font-bold text-slate-400 text-right uppercase tracking-[0.4em]">DOCUMENTO CONFIDENCIAL • RESERVADO</div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ReportsPanel;
