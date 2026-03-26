
import React, { useState } from 'react';
import { PlusIcon } from './Icons';

interface Props {
  onAdd: (name: string, amperage: number) => void;
}

export const CircuitForm: React.FC<Props> = ({ onAdd }) => {
  const [name, setName] = useState('');
  const [amperage, setAmperage] = useState('10');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amperage) return;
    onAdd(name, parseInt(amperage));
    setName('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input 
        type="text" 
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Nome do Ponto/Vara"
        className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm outline-none focus:border-slate-600 transition-colors w-full sm:w-auto"
      />
      <select 
        value={amperage}
        onChange={e => setAmperage(e.target.value)}
        className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm outline-none focus:border-slate-600"
      >
        <option value="10">10A (Dimmer/Non Dimmer)</option>
        <option value="16">16A (Non Dimmer)</option>
        <option value="25">25A (5K Non Dimmer)</option>
        <option value="32">32A</option>
        <option value="63">63A</option>
        <option value="125">125A</option>
      </select>
      <button 
        type="submit"
        className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl transition-colors border border-slate-700 whitespace-nowrap text-sm font-medium"
      >
        Novo Ponto
      </button>
    </form>
  );
};
