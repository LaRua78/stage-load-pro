
import React, { useState } from 'react';
import { PlusIcon } from './Icons';

interface Props {
  onAdd: (name: string, wattage: number) => void;
}

const MASTER_CATALOG = [
  { name: 'Ayrton Nando 502 Wash', wattage: 550 },
  { name: 'Ayrton Rivale Profile', wattage: 700 },
  { name: 'Ayrton Stradale Profile', wattage: 630 },
  { name: 'Ayrton WildSun K9 Wash', wattage: 1500 },
  { name: 'Chauvet COLORado 1 Quad', wattage: 119 },
  { name: 'Chauvet COLORado 1-Tri Tour', wattage: 50 },
  { name: 'Chauvet Maverick Force S Spot', wattage: 521 },
  { name: 'Chroma-Q Color Force 48', wattage: 480 },
  { name: 'Chroma-Q Color Force 72', wattage: 800 },
  { name: 'ETC Source Four LED Series 3', wattage: 375 },
  { name: 'GLP X4s', wattage: 150 },
  { name: 'Leding D-BOLT W', wattage: 700 },
  { name: 'Leding SolarZoom RGBW', wattage: 128 },
  { name: 'Robe Robin Spiider RGBA', wattage: 660 },
  { name: 'Robert Juliat Bizet (671SX VW)', wattage: 500 },
  { name: 'Robert Juliat Bizet (674SX VW)', wattage: 500 },
  { name: 'Robert Juliat Sully (315LF 4C)', wattage: 200 },
].sort((a, b) => a.name.localeCompare(b.name));

export const ProjectorForm: React.FC<Props> = ({ onAdd }) => {
  const [name, setName] = useState('');
  const [wattage, setWattage] = useState('');

  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = MASTER_CATALOG.find(m => m.name === e.target.value);
    if (selected) {
      onAdd(selected.name, selected.wattage);
      e.target.value = ""; // reset dropdown
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !wattage) return;
    onAdd(name, parseInt(wattage));
    setName('');
    setWattage('');
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Seleção Rápida (Catálogo)</label>
        <select 
          onChange={handleSelect}
          defaultValue=""
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-amber-500/50 outline-none transition-all cursor-pointer hover:border-slate-700"
        >
          <option value="" disabled>Escolher do catálogo...</option>
          {MASTER_CATALOG.map((item, idx) => (
            <option key={idx} value={item.name}>{item.name} ({item.wattage}W)</option>
          ))}
        </select>
      </div>

      <div className="relative py-2 flex items-center gap-4">
        <div className="flex-1 h-px bg-slate-800"></div>
        <span className="text-[10px] font-bold text-slate-600 uppercase">Ou Personalizado</span>
        <div className="flex-1 h-px bg-slate-800"></div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input 
            type="text" 
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Nome do Equipamento"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-amber-500/50 outline-none transition-all"
          />
        </div>
        <div className="flex gap-2">
          <input 
            type="number" 
            value={wattage}
            onChange={e => setWattage(e.target.value)}
            placeholder="Watts (Ex: 1000)"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-amber-500/50 outline-none transition-all"
          />
          <button 
            type="submit"
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2 rounded-xl transition-all shadow-lg shadow-amber-500/20 active:scale-95 font-bold"
          >
            <PlusIcon className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
};
