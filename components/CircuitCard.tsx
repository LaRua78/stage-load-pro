
import React from 'react';
import { Circuit, Projector } from '../types';
import { TrashIcon, WarningIcon } from './Icons';

interface Props {
  circuit: Circuit;
  inventory: Projector[];
  onAssign: (circuitId: string, projectorId: string, delta: number) => void;
  onDelete: () => void;
}

export const CircuitCard: React.FC<Props> = ({ circuit, inventory, onAssign, onDelete }) => {
  const totalWatts = circuit.assignedProjectors.reduce((sum, ap) => {
    const proj = inventory.find(p => p.id === ap.projectorId);
    return sum + (proj ? proj.wattage * ap.quantity : 0);
  }, 0);

  const totalAmps = totalWatts / circuit.voltage;
  const utilization = (totalAmps / circuit.amperage) * 100;
  const isOverloaded = utilization > 100;
  const isDanger = utilization > 80;
  
  const remainingAmps = Math.max(0, (circuit.amperage * 0.8) - totalAmps);

  const getStatusColor = () => {
    if (isOverloaded) return 'bg-red-500';
    if (isDanger) return 'bg-amber-500';
    return 'bg-green-500';
  };

  return (
    <div className={`bg-slate-900 border-2 rounded-[32px] overflow-hidden transition-all duration-300 ${isOverloaded ? 'border-red-500 shadow-2xl shadow-red-500/10' : isDanger ? 'border-amber-500/50 shadow-lg shadow-amber-500/5' : 'border-slate-800 hover:border-slate-700'}`}>
      {/* Circuit Header */}
      <div className="p-6 pb-4 flex justify-between items-start">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-2 h-2 rounded-full animate-pulse ${getStatusColor()}`}></span>
            <h3 className="text-xl font-black text-white">{circuit.name}</h3>
          </div>
          <div className="flex gap-2">
            <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-800 text-slate-400 rounded-md border border-slate-700">{circuit.amperage}A Máx</span>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-800 text-slate-400 rounded-md border border-slate-700">230V</span>
          </div>
        </div>
        <button 
          onClick={onDelete}
          className="p-2.5 text-slate-700 hover:text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>

      <div className="px-6 pb-6 space-y-6">
        {/* Main Meter */}
        <div className="space-y-3">
          <div className="flex justify-between items-end">
             <div className="leading-tight">
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Carga Atual</p>
               <p className={`text-2xl font-black ${isOverloaded ? 'text-red-500' : isDanger ? 'text-amber-500' : 'text-slate-100'}`}>
                 {totalAmps.toFixed(2)}<span className="text-sm ml-1 opacity-60">Amperes</span>
               </p>
             </div>
             <div className="text-right">
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Utilização</p>
               <p className={`text-lg font-bold ${isOverloaded ? 'text-red-500' : 'text-slate-400'}`}>{utilization.toFixed(1)}%</p>
             </div>
          </div>
          
          <div className="h-4 bg-slate-950 rounded-full p-1 border border-slate-800">
            <div 
              className={`h-full rounded-full transition-all duration-700 ease-out shadow-inner ${getStatusColor()}`} 
              style={{ width: `${Math.min(utilization, 100)}%` }}
            />
          </div>

          <div className="flex justify-between">
            <p className="text-[10px] text-slate-500 font-bold uppercase">{totalWatts.toLocaleString()} Watts Totais</p>
            {!isDanger && !isOverloaded && (
               <p className="text-[10px] text-green-500/80 font-bold uppercase">Folga Segura: {remainingAmps.toFixed(1)}A</p>
            )}
          </div>
        </div>

        {isOverloaded && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex gap-3 text-red-500 text-xs font-bold animate-pulse">
            <WarningIcon className="w-5 h-5 shrink-0" />
            <p>SOBRECARGA DETETADA! O disjuntor irá disparar. Reduza a carga imediatamente.</p>
          </div>
        )}

        {/* Projector List in Circuit */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Inventário do Ponto</h4>
          
          {inventory.length === 0 ? (
             <p className="text-[11px] text-slate-600 italic">Adicione projetores ao equipamento ativo primeiro.</p>
          ) : (
            <div className="space-y-2">
              {inventory.map(p => {
                const assigned = circuit.assignedProjectors.find(ap => ap.projectorId === p.id);
                const hasAssigned = (assigned?.quantity || 0) > 0;
                
                return (
                  <div key={p.id} className={`flex items-center justify-between p-2.5 rounded-2xl transition-all ${hasAssigned ? 'bg-slate-800/50 border border-slate-700/50' : 'opacity-40 grayscale'}`}>
                    <div className="flex-1 min-w-0 pr-2">
                      <p className="text-xs font-bold truncate text-slate-200">{p.name}</p>
                      <p className="text-[9px] text-slate-500 font-mono">{(p.wattage/230).toFixed(2)}A / un</p>
                    </div>
                    <div className="flex items-center gap-2 bg-slate-950/50 p-1 rounded-xl">
                      <button 
                        onClick={() => onAssign(circuit.id, p.id, -1)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 active:scale-90 transition-all font-bold"
                      >
                        -
                      </button>
                      <span className={`w-6 text-center text-xs font-black ${hasAssigned ? 'text-amber-500' : 'text-slate-700'}`}>
                        {assigned?.quantity || 0}
                      </span>
                      <button 
                        onClick={() => onAssign(circuit.id, p.id, 1)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-400 active:scale-90 transition-all font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
