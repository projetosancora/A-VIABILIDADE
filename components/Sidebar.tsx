
import React from 'react';
import { Icons } from '../constants';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const menuItems = [
    { id: 'map', label: 'Mapa Interativo', icon: <Icons.Map /> },
    { id: 'catalog', label: 'Catálogo de Áreas', icon: <Icons.Layout /> },
    { id: 'viability', label: 'Estudo de Viabilidade', icon: <Icons.Calculator /> },
    { id: 'reports', label: 'Relatórios & Export', icon: <Icons.FileText /> },
    { id: 'urban', label: 'Análise Urbanística', icon: <Icons.Layers /> },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-400 flex flex-col h-full border-r border-slate-800">
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-xl">G</div>
        <h1 className="text-white font-bold text-lg tracking-tight">GeoViabilidade</h1>
      </div>
      
      <nav className="flex-1 mt-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`w-full flex items-center gap-3 px-6 py-4 transition-colors text-sm font-medium ${
              activeTab === item.id 
                ? 'bg-slate-800 text-blue-400 border-r-2 border-blue-500' 
                : 'hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <button className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:text-white transition-colors">
          <Icons.Settings />
          Configurações
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
