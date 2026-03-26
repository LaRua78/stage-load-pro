import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { BoltIcon } from './Icons';

interface Props {
  onUnlocked: () => void;
}

export const LicenseScreen: React.FC<Props> = ({ onUnlocked }) => {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    checkLicense();
  }, []);

  const getDeviceId = async () => {
    let id = localStorage.getItem('sl_device_id');
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID 
        ? crypto.randomUUID() 
        : 'sl-' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('sl_device_id', id);
      // Regista a instalação de forma assíncrona
      if (supabase) {
        supabase.from('sl_installations').insert([{ device_id: id }]).then(() => {}).catch(console.error);
      }
    }
    return id;
  };

  const checkLicense = async () => {
    try {
      // Se as variáveis de ambiente não estiverem configuradas, não bloqueia (modo dev local)
      if (!supabase) {
        console.warn("Supabase não configurado. A ignorar verificação de licença.");
        onUnlocked();
        return;
      }

      const deviceId = await getDeviceId();
      const savedKey = localStorage.getItem('sl_license_key');

      if (!savedKey) {
        return;
      }

      const { data, error } = await supabase
        .from('sl_licenses')
        .select('*')
        .eq('key', savedKey)
        .eq('device_id', deviceId)
        .single();

      if (data && data.status === 'active') {
        const expiresAt = new Date(data.expires_at);
        if (expiresAt > new Date()) {
          onUnlocked();
          return;
        } else {
          // Expirou
          await supabase.from('sl_licenses').update({ status: 'expired' }).eq('id', data.id);
          localStorage.removeItem('sl_license_key');
          setError('A sua licença expirou. Por favor, insira uma nova chave.');
        }
      } else {
        localStorage.removeItem('sl_license_key');
      }
    } catch (err) {
      console.error("Erro ao verificar licença:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) return;
    
    if (!supabase) {
      setError('Supabase não configurado. Não é possível ativar a licença.');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const deviceId = await getDeviceId();

      const { data, error } = await supabase
        .from('sl_licenses')
        .select('*')
        .eq('key', key.trim())
        .single();

      if (error || !data) {
        setError('Chave inválida ou inexistente.');
        setLoading(false);
        return;
      }

      if (data.status === 'available') {
        // Ativar nova chave
        const expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + data.duration_months);

        const { error: updateError } = await supabase
          .from('sl_licenses')
          .update({
            status: 'active',
            device_id: deviceId,
            activated_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString()
          })
          .eq('id', data.id)
          .eq('status', 'available');

        if (updateError) {
          setError('Erro ao ativar a chave. Tente novamente.');
        } else {
          localStorage.setItem('sl_license_key', key.trim());
          onUnlocked();
        }
      } else if (data.status === 'active' && data.device_id === deviceId) {
        // Chave já ativa neste dispositivo
        const expiresAt = new Date(data.expires_at);
        if (expiresAt > new Date()) {
          localStorage.setItem('sl_license_key', key.trim());
          onUnlocked();
        } else {
          setError('Esta licença já expirou.');
        }
      } else {
        setError('Esta chave já se encontra em uso noutro dispositivo ou expirou.');
      }
    } catch (err) {
      setError('Erro de ligação ao servidor.');
    }
    
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white">
        <BoltIcon className="w-12 h-12 text-amber-500 animate-pulse mb-4" />
        <p className="text-sm font-bold tracking-widest uppercase text-slate-400">A verificar licença...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[32px] p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 blur-[80px] -mr-32 -mt-32 rounded-full pointer-events-none"></div>
        
        <div className="relative z-10">
          <div className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20 mb-6">
            <BoltIcon className="w-8 h-8" />
          </div>
          
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">StageLoad Pro</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">Insira a sua chave de licença para aceder à aplicação.</p>

          <form onSubmit={handleActivate} className="space-y-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 block">Chave de Ativação</label>
              <input 
                type="text" 
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="SL-XXXX-XXXX-XXXX" 
                className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm font-mono font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-amber-500 transition-colors uppercase" 
              />
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-xs font-bold">
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading || !key.trim()}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-black rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20"
            >
              ATIVAR LICENÇA
            </button>
          </form>
          
          <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 mt-6 font-medium">
            Precisa de uma licença? Contacte o administrador.
          </p>
        </div>
      </div>
    </div>
  );
};
