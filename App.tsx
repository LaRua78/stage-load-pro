
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Projector, Bar, PlannedItem } from './types';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { LicenseScreen } from './components/LicenseScreen';
import { 
  PlusIcon, 
  LightBulbIcon, 
  BoltIcon, 
  TrashIcon, 
  CalculatorIcon,
  LayersIcon,
  PrinterIcon,
  WarningIcon,
  ImportIcon,
  ExportIcon,
  ChartBarIcon,
  SunIcon,
  MoonIcon
} from './components/Icons';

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
  { name: 'Robert Juliat Sully (315LF 4C)', wattage: 200 },
].sort((a, b) => a.name.localeCompare(b.name));

const App: React.FC = () => {
  const [isLicensed, setIsLicensed] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('stageload-theme') as 'light' | 'dark') || 'dark';
  });
  const [bars, setBars] = useState<Bar[]>([
    { id: 'b1', name: 'Vara de Iluminação 1', limitAmps: 10, items: [] }
  ]);
  const [activeBarId, setActiveBarId] = useState<string>('b1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [catalogQtys, setCatalogQtys] = useState<Record<string, number>>({});
  const [projectTitle, setProjectTitle] = useState<string>("");
  const [installable, setInstallable] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const voltage = 230;

  useEffect(() => {
    localStorage.setItem('stageload-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const handlePwaReady = () => setInstallable(true);
    window.addEventListener('pwa-ready-to-install', handlePwaReady);
    if ((window as any).deferredPrompt) setInstallable(true);
    return () => window.removeEventListener('pwa-ready-to-install', handlePwaReady);
  }, []);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  const handleInstallApp = async () => {
    const promptEvent = (window as any).deferredPrompt;
    if (!promptEvent) return;
    promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    (window as any).deferredPrompt = null;
    setInstallable(false);
  };

  const activeBar = bars.find(b => b.id === activeBarId) || bars[0];

  const totalInstallationAmps = useMemo(() => {
    return bars.reduce((acc, bar) => acc + bar.items.reduce((s, i) => s + (i.wattage * i.count), 0) / voltage, 0);
  }, [bars]);

  const totalEquipmentsCount = useMemo(() => {
    return bars.reduce((acc, bar) => acc + bar.items.reduce((s, i) => s + i.count, 0), 0);
  }, [bars]);

  const totalWattsCount = useMemo(() => {
    return bars.reduce((acc, bar) => acc + bar.items.reduce((s, i) => s + (i.wattage * i.count), 0), 0);
  }, [bars]);

  const addBar = () => {
    const newBar: Bar = {
      id: Math.random().toString(36).substr(2, 9),
      name: `Vara ${bars.length + 1}`,
      limitAmps: 10,
      items: []
    };
    setBars([...bars, newBar]);
    setActiveBarId(newBar.id);
  };

  const removeBar = (id: string) => {
    if (bars.length <= 1) return;
    const newBars = bars.filter(b => b.id !== id);
    setBars(newBars);
    if (activeBarId === id) setActiveBarId(newBars[0].id);
  };

  const updateBarName = (id: string, name: string) => {
    setBars(bars.map(b => b.id === id ? { ...b, name } : b));
  };

  const updateBarLimit = (id: string, limitAmps: number) => {
    setBars(bars.map(b => b.id === id ? { ...b, limitAmps } : b));
  };

  const addToPlan = (name: string, wattage: number) => {
    const qtyToAdd = catalogQtys[name] || 1;
    setBars(bars.map(b => {
      if (b.id !== activeBarId) return b;
      const newItem: PlannedItem = {
        id: Math.random().toString(36).substr(2, 9),
        planId: Math.random().toString(36).substr(2, 9),
        name,
        wattage,
        count: qtyToAdd
      };
      return { ...b, items: [...b.items, newItem] };
    }));
    setCatalogQtys(prev => ({ ...prev, [name]: 1 }));
  };

  const removeFromPlan = (planId: string) => {
    setBars(bars.map(b => {
      if (b.id !== activeBarId) return b;
      return { ...b, items: b.items.filter(item => item.planId !== planId) };
    }));
  };

  const calculateCircuits = (items: PlannedItem[], limit: number) => {
    interface CircuitGroup {
      items: { name: string; count: number; wattage: number }[];
      totalWatts: number;
      totalAmps: number;
    }
    const result: CircuitGroup[] = [];
    let currentCircuit: CircuitGroup = { items: [], totalWatts: 0, totalAmps: 0 };
    const workQueue = items.map(i => ({ ...i }));
    while (workQueue.length > 0) {
      const item = workQueue[0];
      const unitAmps = item.wattage / voltage;
      const availableAmps = limit - currentCircuit.totalAmps;
      const fitCount = Math.floor(availableAmps / unitAmps);
      if (fitCount > 0) {
        const countToTake = Math.min(fitCount, item.count);
        const existingInCircuit = currentCircuit.items.find(i => i.name === item.name);
        if (existingInCircuit) {
          existingInCircuit.count += countToTake;
        } else {
          currentCircuit.items.push({ name: item.name, count: countToTake, wattage: item.wattage });
        }
        currentCircuit.totalWatts += (item.wattage * countToTake);
        currentCircuit.totalAmps = currentCircuit.totalWatts / voltage;
        item.count -= countToTake;
        if (item.count <= 0) workQueue.shift();
      } else {
        if (currentCircuit.totalWatts > 0) {
          result.push(currentCircuit);
          currentCircuit = { items: [], totalWatts: 0, totalAmps: 0 };
        } else {
          currentCircuit.items.push({ name: item.name, count: 1, wattage: item.wattage });
          currentCircuit.totalWatts += item.wattage;
          currentCircuit.totalAmps = item.wattage / voltage;
          item.count -= 1;
          if (item.count <= 0) workQueue.shift();
          result.push(currentCircuit);
          currentCircuit = { items: [], totalWatts: 0, totalAmps: 0 };
        }
      }
    }
    if (currentCircuit.totalWatts > 0) result.push(currentCircuit);
    return result;
  };

  const activeCircuits = useMemo(() => calculateCircuits(activeBar.items, activeBar.limitAmps), [activeBar]);

  const generatePDF = () => {
    setIsGenerating(true);
    const doc = new jsPDF();
    const timestamp = new Date().toLocaleString('pt-PT');
    doc.setFontSize(22);
    doc.setTextColor(245, 158, 11);
    doc.text("StageLoad Pro - Relatório de Carga", 14, 22);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Gerado em: ${timestamp}`, 14, 30);
    doc.text(`Projeto: ${projectTitle || 'Sem Identificação'}`, 14, 35);
    doc.setDrawColor(200);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, 42, 182, 30, 3, 3, 'FD');
    doc.setFontSize(11);
    doc.setTextColor(50);
    doc.text("Resumo da Instalação:", 20, 50);
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text(`${(totalWattsCount/1000).toFixed(2)} kW`, 20, 62);
    doc.setFontSize(9);
    doc.text("POTÊNCIA TOTAL", 20, 68);
    doc.setFontSize(14);
    doc.text(`${totalInstallationAmps.toFixed(1)} A`, 80, 62);
    doc.setFontSize(9);
    doc.text("CORRENTE ESTIMADA", 80, 68);
    doc.setFontSize(14);
    doc.text(`${totalEquipmentsCount}`, 150, 62);
    doc.setFontSize(9);
    doc.text("EQUIPAMENTOS", 150, 68);
    let currentY = 85;
    bars.forEach((bar) => {
      if (bar.items.length === 0) return;
      if (currentY > 230) { doc.addPage(); currentY = 20; }
      doc.setFontSize(14);
      doc.setTextColor(30, 58, 138);
      doc.text(`${bar.name.toUpperCase()}`, 14, currentY);
      const barWatts = bar.items.reduce((s, i) => s + (i.wattage * i.count), 0);
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text(`Limite Disjuntor: ${bar.limitAmps}A | Consumo Estimado: ${(barWatts/230).toFixed(1)}A`, 14, currentY + 6);
      currentY += 12;
      const circuits = calculateCircuits(bar.items, bar.limitAmps);
      circuits.forEach((circ, cIdx) => {
        const tableData = circ.items.map(item => [`${item.count}x`, item.name, `${item.wattage}W`, `${(item.wattage * item.count).toLocaleString()}W`, `${(item.wattage * item.count / 230).toFixed(2)}A`]);
        autoTable(doc, {
          startY: currentY,
          head: [[`PT${cIdx+1}`, 'Equipamento', 'Unit.', 'Total Watts', 'Corrente']],
          body: tableData,
          theme: 'grid',
          headStyles: { fillColor: [51, 65, 85], fontSize: 8 },
          styles: { fontSize: 8, cellPadding: 2 },
          columnStyles: { 0: { cellWidth: 15 }, 2: { cellWidth: 20 }, 3: { cellWidth: 30, halign: 'right' }, 4: { cellWidth: 25, halign: 'right' } },
          foot: [['', `Total Circuito PT${cIdx+1}`, '', `${circ.totalWatts.toLocaleString()}W`, `${circ.totalAmps.toFixed(2)}A`]],
          footStyles: { fillColor: [241, 245, 249], textColor: [0, 0, 0], fontStyle: 'bold' }
        });
        currentY = (doc as any).lastAutoTable.finalY + 10;
        if (currentY > 250) { doc.addPage(); currentY = 20; }
      });
      currentY += 5;
    });
    doc.setFontSize(8);
    doc.setTextColor(150);
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.text(`StageLoad Pro Technical Data - Página ${i} de ${pageCount} - Cálculos 230V nominais.`, 105, 285, { align: 'center' });
    }
    const fileName = projectTitle ? `${projectTitle}-StageLoad.pdf` : `StageLoad_${new Date().getTime()}.pdf`;
    doc.save(fileName);
    setIsGenerating(false);
  };

  const exportProjectJson = () => {
    const dataStr = JSON.stringify({ bars, projectTitle }, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', `StageLoad_Projeto_${new Date().toISOString().split('T')[0]}.json`);
    linkElement.click();
  };

  const importProjectJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (json.bars) { setBars(json.bars); setProjectTitle(json.projectTitle || ""); setActiveBarId(json.bars[0].id); }
        alert('Projeto importado com sucesso!');
      } catch (err) { alert('Erro ao importar projeto.'); }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  if (!isLicensed) {
    return <LicenseScreen onUnlocked={() => setIsLicensed(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 flex flex-col font-sans transition-colors duration-300 overflow-x-hidden selection:bg-amber-500/30">
      <div id="main-ui" className="flex flex-col min-h-screen">
        <header className="border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20">
                <BoltIcon className="w-6 h-6" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-black tracking-tight leading-none">StageLoad Pro</h1>
                <p className="text-[10px] text-amber-500 dark:text-amber-400 font-bold uppercase tracking-widest leading-none mt-1">Cálculo de Carga (PT-PT)</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={toggleTheme}
                className="p-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-slate-600 dark:text-slate-400"
                title={theme === 'dark' ? "Ativar Modo Claro" : "Ativar Modo Escuro"}
              >
                {theme === 'dark' ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
              </button>
              
              <input type="file" ref={fileInputRef} onChange={importProjectJson} className="hidden" accept=".json" />
              <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all text-[11px] font-bold">
                <ImportIcon className="w-4 h-4 text-blue-500 dark:text-blue-400" /> <span className="hidden lg:inline">ABRIR</span>
              </button>
              <button onClick={exportProjectJson} className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all text-[11px] font-bold">
                <ExportIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> <span className="hidden lg:inline">GUARDAR</span>
              </button>
              
              <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1 md:mx-2"></div>

              <button onClick={() => setShowSummary(!showSummary)} className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all text-[11px] font-bold border ${showSummary ? 'bg-amber-500/10 border-amber-500/50 text-amber-600 dark:text-amber-500' : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'}`}>
                <ChartBarIcon className="w-4 h-4" /> <span className="hidden md:inline">RESUMO</span>
              </button>

              <button onClick={generatePDF} disabled={isGenerating} className={`group flex items-center gap-2 px-5 py-2.5 border rounded-xl transition-all text-[11px] font-black shadow-xl ${isGenerating ? 'bg-slate-200 dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-400 cursor-wait' : 'bg-amber-500 text-slate-950 border-amber-600 hover:bg-amber-400 hover:scale-105 active:scale-95'}`}>
                <PrinterIcon className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">{isGenerating ? 'A GERAR...' : 'EXPORTAR PDF'}</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-32">
          <aside className="lg:col-span-3 space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl transition-colors">
               <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 mb-4">
                  <CalculatorIcon className="w-5 h-5" />
                  <h2 className="text-xs font-black uppercase tracking-wider">Configuração do Projeto</h2>
               </div>
               <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1 block">Nome do Projeto / Sala</label>
                    <input type="text" value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} placeholder="Ex: Palco Principal" className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500 transition-colors" />
                  </div>
               </div>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl transition-colors">
               <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                    <LayersIcon className="w-5 h-5" />
                    <h2 className="text-xs font-black uppercase tracking-wider">Varas / Truss</h2>
                  </div>
                  <button onClick={addBar} className="w-8 h-8 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg flex items-center justify-center hover:bg-blue-500 hover:text-white transition-all shadow-lg" title="Nova Vara">
                    <PlusIcon className="w-4 h-4" />
                  </button>
               </div>
               <div className="space-y-2">
                  {bars.map(bar => (
                    <div key={bar.id} onClick={() => setActiveBarId(bar.id)} className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${activeBarId === bar.id ? 'bg-blue-500/10 border-blue-500/50 text-blue-600 dark:text-blue-400' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:border-slate-400 dark:hover:border-slate-500'}`}>
                      <span className="font-bold text-sm truncate">{bar.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono opacity-60">{bar.items.reduce((s, i) => s + i.count, 0)} eq.</span>
                        {bars.length > 1 && (
                          <button onClick={(e) => { e.stopPropagation(); removeBar(bar.id); }} className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"><TrashIcon className="w-3 h-3" /></button>
                        )}
                      </div>
                    </div>
                  ))}
               </div>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl transition-colors">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-6">
                <LightBulbIcon className="w-5 h-5" />
                <h2 className="text-xs font-black uppercase tracking-wider">Catálogo Técnico</h2>
              </div>
              <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                {MASTER_CATALOG.map((p, idx) => (
                  <div key={idx} className="group p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/30 hover:border-amber-500/30 transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-sm leading-tight text-slate-800 dark:text-slate-200 truncate">{p.name}</p>
                        <p className="text-[12px] text-amber-600 dark:text-amber-500/70 font-mono mt-0.5">{p.wattage}W ({(p.wattage/voltage).toFixed(2)}A)</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-white dark:bg-slate-950/50 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700/50 flex-1">
                        <button onClick={() => setCatalogQtys(prev => ({ ...prev, [p.name]: Math.max(1, (prev[p.name] || 1) - 1) }))} className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white">-</button>
                        <input type="number" value={catalogQtys[p.name] || 1} onChange={(e) => setCatalogQtys(prev => ({ ...prev, [p.name]: Math.max(1, parseInt(e.target.value)) }))} className="w-full bg-transparent text-center text-xs font-black outline-none" />
                        <button onClick={() => setCatalogQtys(prev => ({ ...prev, [p.name]: (prev[p.name] || 1) + 1 }))} className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white">+</button>
                      </div>
                      <button onClick={() => addToPlan(p.name, p.wattage)} className="h-7 px-3 flex items-center justify-center rounded-lg bg-amber-500 text-slate-950 text-[10px] font-black hover:bg-amber-400 transition-colors active:scale-95">ADD</button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </aside>

          <section className="lg:col-span-9 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[32px] p-4 sm:p-8 shadow-2xl relative overflow-hidden transition-colors">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-[100px] -mr-32 -mt-32 rounded-full"></div>
              
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border-b border-slate-100 dark:border-slate-800 pb-8 relative z-10">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">{projectTitle || 'Carga Direta'}</span>
                  </div>
                  <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Identificação da Vara / Truss</label>
                  <input type="text" value={activeBar.name} onChange={(e) => updateBarName(activeBar.id, e.target.value)} className="bg-transparent border-b border-slate-200 dark:border-slate-700 text-2xl sm:text-3xl font-black text-slate-900 dark:text-white focus:border-amber-500 outline-none w-full pb-1 transition-all" />
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 rounded-2xl px-6 py-3 border border-slate-200 dark:border-slate-700 shadow-inner">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-1">Proteção (Amperagem)</p>
                  <select value={activeBar.limitAmps} onChange={(e) => updateBarLimit(activeBar.id, Number(e.target.value))} className="bg-transparent text-xl font-black text-amber-600 dark:text-amber-500 outline-none cursor-pointer">
                    {[10, 16, 25, 32, 63, 125].map(a => <option key={a} value={a}>{a}A</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-8 sm:space-y-12 relative z-10">
                {activeBar.items.length === 0 ? (
                  <div className="py-24 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950/30 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[40px] text-slate-400 dark:text-slate-500 group hover:border-amber-500/20 transition-all">
                    <CalculatorIcon className="w-16 h-16 mb-4 opacity-5 group-hover:opacity-10 transition-opacity" />
                    <p className="font-black uppercase tracking-widest text-sm text-center">Inicia o Teu Plano</p>
                    <p className="text-xs opacity-60 text-center px-4 max-w-xs mt-2">Os equipamentos serão agrupados automaticamente por circuitos.</p>
                  </div>
                ) : (
                  activeCircuits.map((circuit, cIdx) => (
                    <div key={cIdx} className="relative group sm:pl-12">
                      <div className="hidden sm:flex absolute left-0 top-0 h-full flex flex-col items-center">
                        <div className="w-12 h-12 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-center shadow-lg font-black text-sm group-hover:border-amber-500/50 transition-colors">
                          PT{cIdx + 1}
                        </div>
                        <div className="flex-1 w-px bg-gradient-to-b from-slate-200 dark:from-slate-700 to-transparent my-2"></div>
                      </div>
                      
                      <div className={`p-5 sm:p-8 rounded-[24px] sm:rounded-[32px] border transition-all duration-500 ${circuit.totalAmps > activeBar.limitAmps ? 'bg-red-500/5 border-red-500/50 shadow-2xl shadow-red-500/5' : circuit.totalAmps > activeBar.limitAmps * 0.8 ? 'bg-amber-500/5 border-amber-500/30' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'}`}>
                        <div className="sm:hidden mb-4 inline-flex items-center justify-center px-3 py-1 bg-white dark:bg-slate-800 rounded-lg text-[10px] font-black border border-slate-200 dark:border-slate-700">PONTO PT{cIdx + 1}</div>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 sm:gap-0 mb-6 sm:mb-8">
                          <div className="flex flex-col flex-1 w-full">
                            <div className="flex items-baseline gap-2">
                              <span className={`text-4xl sm:text-5xl font-black tabular-nums tracking-tighter ${circuit.totalAmps > activeBar.limitAmps ? 'text-red-500' : circuit.totalAmps > activeBar.limitAmps * 0.8 ? 'text-amber-500' : 'text-slate-800 dark:text-slate-100'}`}>{circuit.totalAmps.toFixed(2)}</span>
                              <span className="text-xs sm:text-sm font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Amperes</span>
                            </div>
                            <div className="mt-2 flex gap-3 items-center">
                              <div className="h-1.5 flex-1 max-w-[120px] bg-slate-200 dark:bg-slate-900 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700">
                                <div className={`h-full transition-all duration-1000 ${circuit.totalAmps > activeBar.limitAmps ? 'bg-red-500' : 'bg-amber-500'}`} style={{ width: `${Math.min((circuit.totalAmps / activeBar.limitAmps) * 100, 100)}%` }}></div>
                              </div>
                              <span className="text-[10px] font-black text-slate-500 dark:text-slate-600 uppercase tracking-tighter shrink-0">{((circuit.totalAmps / activeBar.limitAmps) * 100).toFixed(0)}% UTILIZAÇÃO</span>
                            </div>
                          </div>
                          <div className="text-left sm:text-right shrink-0">
                             <span className="text-sm sm:text-base font-black text-slate-800 dark:text-white block">{circuit.totalWatts.toLocaleString()} Watts</span>
                             <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Limite PT: {activeBar.limitAmps}A</span>
                          </div>
                        </div>
                        {circuit.totalAmps > activeBar.limitAmps && (
                          <div className="mb-6 bg-red-500/10 border border-red-500/20 rounded-2xl p-4 flex gap-3 text-red-600 dark:text-red-400 text-[11px] font-black animate-pulse">
                            <WarningIcon className="w-5 h-5 shrink-0" /> <p>ALERTA: SOBRECARGA! O consumo excede a proteção elétrica.</p>
                          </div>
                        )}
                        <div className="grid grid-cols-1 gap-3">
                          {circuit.items.map((item, iIdx) => (
                            <div key={`${item.name}-${iIdx}`} className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-950/40 rounded-2xl border border-slate-200 dark:border-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600 transition-all group/item shadow-sm">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-slate-100 dark:bg-slate-900 rounded-xl text-amber-600 dark:text-amber-500 font-black text-xs border border-slate-200 dark:border-slate-800 shadow-inner">{item.count}</div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-black text-slate-800 dark:text-slate-200 truncate">{item.name}</p>
                                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{(item.wattage * item.count / voltage).toFixed(2)}A total</p>
                                </div>
                              </div>
                              <button onClick={() => removeFromPlan(activeBar.items.find(ai => ai.name === item.name)?.planId || "")} className="p-2 ml-2 text-slate-300 dark:text-slate-700 hover:text-red-500 transition-colors"><TrashIcon className="w-4 h-4" /></button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </main>

        <footer className="mt-auto border-t border-slate-200 dark:border-slate-900 bg-white dark:bg-slate-950/80 py-8 text-center text-slate-400 dark:text-slate-500 relative z-10">
          <div className="max-w-7xl mx-auto px-4">
            <p className="text-[10px] font-bold tracking-[0.2em] uppercase opacity-60 flex items-center justify-center gap-3">
              <span>StageLoad Pro v1.6.0</span> <span className="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800"></span> <span>Engenharia de Palco</span>
            </p>
          </div>
        </footer>

        {showSummary && (
          <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-3 sm:px-4 animate-in">
            <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-4 sm:px-8 py-6 rounded-[24px] sm:rounded-[32px] shadow-2xl flex flex-col gap-4 backdrop-blur-2xl border-b-amber-500/50 relative transition-colors">
              <button onClick={() => setShowSummary(false)} className="absolute -top-3 -right-3 w-8 h-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 shadow-lg transition-colors"><PlusIcon className="w-4 h-4 rotate-45" /></button>
              <div className="flex items-center justify-around">
                <div className="text-center">
                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Carga Global</p>
                  <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-none tracking-tighter tabular-nums">{totalInstallationAmps.toFixed(1)}<span className="text-sm ml-0.5 font-black text-amber-600 dark:text-amber-500">A</span></p>
                </div>
                <div className="w-px h-8 sm:h-10 bg-slate-200 dark:bg-slate-800"></div>
                <div className="text-center">
                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Total Eq.</p>
                  <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-none tracking-tighter tabular-nums">{totalEquipmentsCount}</p>
                </div>
                <div className="w-px h-8 sm:h-10 bg-slate-200 dark:bg-slate-800"></div>
                <div className="text-center">
                  <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Potência</p>
                  <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-none tracking-tighter tabular-nums">{(totalWattsCount / 1000).toFixed(1)}<span className="text-sm ml-0.5 font-black text-amber-600 dark:text-amber-500">kW</span></p>
                </div>
              </div>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
};

export default App;
