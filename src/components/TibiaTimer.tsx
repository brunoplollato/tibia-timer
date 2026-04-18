'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

const CICLO_GATE = 47000; 
const TEMPO_TRAJETO = 9000;
const TEMPO_AVISO = 10000;

export default function TibiaTimer() {
  const [lastGateOpen, setLastGateOpen] = useState<number | null>(null);
  const [timeLeftToWalk, setTimeLeftToWalk] = useState<number>(0);
  const [gateOpeningIn, setGateOpeningIn] = useState<number>(0);
  const hasAlerted = useRef(false);
  const audioCtx = useRef<AudioContext | null>(null);

  const playBeep = useCallback((freq = 880, duration = 0.2) => {
    if (!audioCtx.current) audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.current.createOscillator();
    const gain = audioCtx.current.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.current.destination);
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.1, audioCtx.current.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.current.currentTime + duration);
    osc.start();
    osc.stop(audioCtx.current.currentTime + duration);
  }, []);

  const sync = useCallback(() => {
    setLastGateOpen(Date.now());
    hasAlerted.current = false;
    if (!audioCtx.current) audioCtx.current = new AudioContext();
  }, []);

  useEffect(() => {
    let frameId: number;

    const tick = () => {
      if (lastGateOpen) {
        const agora = Date.now();
        const tempoDesdeAbertura = (agora - lastGateOpen) % CICLO_GATE;
        const tempoParaProximaAbertura = CICLO_GATE - tempoDesdeAbertura;
        
        let walkCount = (tempoParaProximaAbertura - TEMPO_TRAJETO) / 1000;
        if (walkCount < 0) walkCount += (CICLO_GATE / 1000);

        setTimeLeftToWalk(walkCount);
        setGateOpeningIn(tempoParaProximaAbertura / 1000);

        // Alerta sonoro aos 10s para a porta abrir
        if (tempoParaProximaAbertura <= TEMPO_AVISO && !hasAlerted.current) {
          playBeep(900, 0.3);
          hasAlerted.current = true;
        }
        if (tempoParaProximaAbertura > TEMPO_AVISO + 1000) {
          hasAlerted.current = false;
        }
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [lastGateOpen, playBeep]);

  // Atalho Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') sync();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sync]);

  const isGoTime = timeLeftToWalk <= 0.2 || timeLeftToWalk > 46.5;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-4">
      <div className="w-full max-w-md p-8 bg-zinc-900 border-2 border-zinc-800 rounded-2xl text-center shadow-2xl">
        <span className="text-zinc-500 uppercase tracking-widest text-sm font-bold">
          {isGoTime ? 'VAI AGORA!' : 'Comece a andar em:'}
        </span>
        
        <div className={`text-8xl font-black my-4 transition-colors ${isGoTime ? 'text-green-500 animate-pulse' : 'text-yellow-500'}`}>
          {lastGateOpen ? (isGoTime ? "GO!" : timeLeftToWalk.toFixed(1) + "s") : "--"}
        </div>

        <button 
          onClick={sync}
          className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all active:scale-95 mb-6"
        >
          SINCRONIZAR ABERTURA (ENTER)
        </button>

        <div className="pt-6 border-t border-zinc-800 text-zinc-400">
          <p className="text-sm">Portão abre em: <span className="text-zinc-200 font-mono">{gateOpeningIn.toFixed(1)}s</span></p>
          <p className="text-[10px] mt-2 text-zinc-600 italic">Aviso sonoro configurado para T-10s</p>
        </div>
      </div>
    </div>
  );
}