import React, { useState, useEffect, useRef } from 'react';
import {
  ZoomIn, ZoomOut, Contrast, Accessibility, X, RotateCcw,
  Sun, Moon, Minus, Volume2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

declare global {
  interface Window {
    VLibras: any;
  }
}

declare module 'react' {
  interface HTMLAttributes<T> extends AriaAttributes, DOMAttributes<T> {
    vw?: string;
    'vw-access-button'?: string;
    'vw-plugin-wrapper'?: string;
  }
}

interface ReadingRulerProps {
  active: boolean;
  height?: number;
  mode?: 'focus' | 'highlight';
}

function ReadingRuler({ active, height = 56, mode = 'focus' }: ReadingRulerProps) {
  const [yPos, setYPos] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight / 2 : 300
  );

  useEffect(() => {
    if (!active) return;

    const handleMouseMove = (e: MouseEvent) => {
      setYPos(e.clientY);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        setYPos(e.touches[0].clientY);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        setYPos((prev) => Math.max(height / 2, prev - 16));
      } else if (e.key === 'ArrowDown') {
        setYPos((prev) => Math.min(window.innerHeight - height / 2, prev + 16));
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, height]);

  if (!active) return null;

  const topY = Math.max(0, yPos - height / 2);
  const bottomY = topY + height;

  if (mode === 'highlight') {
    return (
      <div className="fixed inset-0 pointer-events-none z-[45]" aria-hidden="true" id="reading-ruler-overlay">
        <div
          style={{ top: `${topY}px`, height: `${height}px` }}
          className="fixed left-0 right-0 border-y-2 border-[#ff8c00] bg-[#ff8c00]/15 dark:bg-[#ff8c00]/20 shadow-[0_0_20px_rgba(255,140,0,0.18)] transition-[top] duration-75 ease-out"
        >
          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#ff8c00]" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#ff8c00]" />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-[45]" aria-hidden="true" id="reading-ruler-overlay">
      <div
        style={{ height: `${topY}px` }}
        className="fixed top-0 left-0 right-0 bg-black/45 dark:bg-black/65 transition-[height] duration-75 ease-out"
      />
      <div
        style={{ top: `${topY}px`, height: `${height}px` }}
        className="fixed left-0 right-0 border-y-2 border-[#ff8c00] bg-transparent shadow-[0_0_0_1px_rgba(255,140,0,0.25)] transition-[top] duration-75 ease-out"
      >
        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-4 rounded-full bg-[#ff8c00]/80" />
      </div>
      <div
        style={{ top: `${bottomY}px` }}
        className="fixed bottom-0 left-0 right-0 bg-black/45 dark:bg-black/65 transition-[top] duration-75 ease-out"
      />
    </div>
  );
}

interface AccessibilityControlsProps {
  fontSizeScale: number;
  setFontSizeScale: (updater: (prev: number) => number) => void;
  highContrast: boolean;
  setHighContrast: (val: boolean) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

export default function AccessibilityControls({
  fontSizeScale,
  setFontSizeScale,
  highContrast,
  setHighContrast,
  darkMode,
  setDarkMode,
}: AccessibilityControlsProps) {
  const [open, setOpen] = useState(false);
  const [spokenAssistant, setSpokenAssistant] = useState(false);
  const [rulerActive, setRulerActive] = useState(false);
  const [rulerHeight, setRulerHeight] = useState<number>(56);
  const [rulerMode, setRulerMode] = useState<'focus' | 'highlight'>('focus');
  const [ptVoices, setPtVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scriptId = 'vlibras-script';
    const existingScript = document.getElementById(scriptId);

    if (!existingScript) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
      script.async = true;
      script.onload = () => {
        if (window.VLibras) {
          new window.VLibras.Widget('https://vlibras.gov.br/app');
        }
      };
      document.body.appendChild(script);
    } else {
      const wrapper = document.querySelector('[vw-plugin-wrapper]');
      if (window.VLibras && wrapper && wrapper.innerHTML === '') {
        new window.VLibras.Widget('https://vlibras.gov.br/app');
      }
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      if (!all.length) return;

      const scoreVoice = (v: SpeechSynthesisVoice) => {
        const lang = v.lang.toLowerCase().replace('_', '-');
        const name = v.name.toLowerCase();
        let score = 0;
        if (lang === 'pt-br') score += 100;
        else if (lang.startsWith('pt')) score += 20;
        if (/natural|online|google/i.test(name)) score += 50;
        if (/francisca|thalita|antonio|maria|daniel/i.test(name)) score += 20;
        return score;
      };

      const filtered = all
        .filter((v) => v.lang.toLowerCase().startsWith('pt'))
        .sort((a, b) => scoreVoice(b) - scoreVoice(a));

      setPtVoices(filtered);
      if (filtered.length > 0) {
        setSelectedVoiceURI((prev) =>
          prev && filtered.some((v) => v.voiceURI === prev) ? prev : filtered[0].voiceURI
        );
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;

    let timeoutId: ReturnType<typeof setTimeout>;

    const speakText = (text: string) => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const chosen = ptVoices.find((v) => v.voiceURI === selectedVoiceURI) || ptVoices[0];
      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang;
      } else {
        utterance.lang = 'pt-BR';
      }
      utterance.rate = speechRate;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('[vw="true"]')) return;

      const el = target.closest(
        'h1, h2, h3, h4, h5, h6, p, a, button, li, label, span, strong, img, [aria-label], [title]'
      ) as HTMLElement | null;
      if (!el) return;

      const textToRead =
        el.getAttribute('aria-label') ||
        el.getAttribute('alt') ||
        el.title ||
        el.innerText;

      if (textToRead && textToRead.trim() !== '' && textToRead.trim().length <= 400) {
        window.speechSynthesis.cancel();
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => {
          speakText(textToRead.trim());
        }, 220);
      }
    };

    if (spokenAssistant) {
      document.addEventListener('mouseover', handleMouseOver);
    } else {
      window.speechSynthesis.cancel();
      document.removeEventListener('mouseover', handleMouseOver);
    }

    return () => {
      clearTimeout(timeoutId);
      window.speechSynthesis.cancel();
      document.removeEventListener('mouseover', handleMouseOver);
    };
  }, [spokenAssistant, ptVoices, selectedVoiceURI, speechRate]);

  const handleIncreaseFont = () => {
    setFontSizeScale((prev) => Math.min(Math.round((prev + 0.1) * 100) / 100, 1.5));
  };

  const handleDecreaseFont = () => {
    setFontSizeScale((prev) => Math.max(Math.round((prev - 0.1) * 100) / 100, 0.85));
  };

  const handleResetFont = () => {
    setFontSizeScale(() => 1);
  };

  return (
    <>
      <ReadingRuler active={rulerActive} height={rulerHeight} mode={rulerMode} />

      <div vw="true" className="enabled">
        <div vw-access-button="true" className="active"></div>
        <div vw-plugin-wrapper="true">
          <div className="vw-plugin-top-wrapper"></div>
        </div>
      </div>

      <div ref={wrapperRef} className="relative" id="accessibility-menu-wrapper">
        <button
          onClick={() => setOpen((prev) => !prev)}
          className={`px-4 py-2 rounded-full font-bold shadow-lg transition-all flex items-center gap-2 ${
            open || darkMode || highContrast || rulerActive || spokenAssistant
              ? 'bg-[#ff8c00] text-white hover:bg-[#e06f00]'
              : 'bg-[#1b1c1c] text-white hover:bg-[#ff8c00]'
          }`}
          aria-expanded={open}
          aria-controls="accessibility-popover"
          aria-label="Abrir menu de acessibilidade"
          title="Acessibilidade"
        >
          <Accessibility size={18} />
          <span>Acessibilidade</span>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              id="accessibility-popover"
              role="dialog"
              aria-label="Opções de Acessibilidade"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.18 }}
              className="absolute bottom-full left-0 mb-3 w-80 max-w-[calc(100vw-3rem)] bg-white rounded-2xl shadow-2xl border border-brand-border p-4 z-50"
            >
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-brand-border">
                <div className="flex items-center gap-2">
                  <Accessibility size={18} className="text-brand-primary" />
                  <h4 className="font-display font-bold text-sm text-brand-primary">Acessibilidade</h4>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
                  aria-label="Fechar menu de acessibilidade"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {/* Tamanho da Fonte */}
                <div className="p-2.5 rounded-xl bg-brand-surface-container-low border border-brand-border space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1b1c1c]">Tamanho da Fonte</span>
                    <span className="font-mono font-bold text-brand-primary" aria-live="polite">
                      {Math.round(fontSizeScale * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={handleDecreaseFont}
                      className="py-1.5 px-2 rounded-lg bg-white border border-gray-200 hover:border-brand-primary-container text-xs font-bold text-[#1b1c1c] flex items-center justify-center gap-1 transition-all"
                      title="Diminuir Fonte"
                      aria-label="Diminuir Fonte"
                    >
                      <ZoomOut size={14} />
                      <span>A-</span>
                    </button>
                    <button
                      onClick={handleResetFont}
                      className="py-1.5 px-2 rounded-lg bg-white border border-gray-200 hover:border-brand-primary-container text-xs font-semibold text-[#1b1c1c] flex items-center justify-center gap-1 transition-all"
                      title="Restaurar 100%"
                      aria-label="Restaurar tamanho da fonte para 100%"
                    >
                      <RotateCcw size={13} />
                      <span>100%</span>
                    </button>
                    <button
                      onClick={handleIncreaseFont}
                      className="py-1.5 px-2 rounded-lg bg-white border border-gray-200 hover:border-brand-primary-container text-xs font-bold text-[#1b1c1c] flex items-center justify-center gap-1 transition-all"
                      title="Aumentar Fonte"
                      aria-label="Aumentar Fonte"
                    >
                      <ZoomIn size={14} />
                      <span>A+</span>
                    </button>
                  </div>
                </div>

                {/* Modo Escuro e Contraste */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setDarkMode(!darkMode)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                      darkMode
                        ? 'bg-brand-primary-container text-white border-transparent'
                        : 'bg-brand-surface-container-low hover:bg-gray-100 text-[#1b1c1c] border-brand-border'
                    }`}
                    aria-label={darkMode ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
                  >
                    {darkMode ? <Sun size={14} /> : <Moon size={14} />}
                    <span>{darkMode ? 'Modo Claro' : 'Modo Escuro'}</span>
                  </button>

                  <button
                    onClick={() => setHighContrast(!highContrast)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all ${
                      highContrast
                        ? 'bg-[#1b1c1c] text-[#ff8c00] border-[#ff8c00]'
                        : 'bg-brand-surface-container-low hover:bg-gray-100 text-[#1b1c1c] border-brand-border'
                    }`}
                    aria-label="Alternar Alto Contraste"
                  >
                    <Contrast size={14} />
                    <span>Contraste</span>
                  </button>
                </div>

                {/* Régua de Leitura */}
                <div className="p-2.5 rounded-xl border border-brand-border bg-brand-surface-container-low space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold flex items-center gap-1.5 text-[#1b1c1c]">
                      <Minus size={14} className="text-brand-primary" />
                      Régua de Leitura
                    </span>
                    <button
                      onClick={() => setRulerActive(!rulerActive)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                        rulerActive
                          ? 'bg-brand-primary-container text-white'
                          : 'bg-white text-gray-700 border border-gray-300'
                      }`}
                    >
                      {rulerActive ? 'Ativada' : 'Ativar'}
                    </button>
                  </div>

                  {rulerActive && (
                    <div className="flex flex-col gap-1.5 pt-1.5 border-t border-brand-border">
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="text-gray-500">Altura:</span>
                        <div className="flex gap-1">
                          {[
                            { label: 'P', value: 36 },
                            { label: 'M', value: 56 },
                            { label: 'G', value: 84 },
                          ].map((opt) => (
                            <button
                              key={opt.label}
                              onClick={() => setRulerHeight(opt.value)}
                              className={`px-2 py-0.5 rounded font-semibold ${
                                rulerHeight === opt.value
                                  ? 'bg-brand-primary text-white'
                                  : 'bg-white text-gray-700 border border-gray-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="text-gray-500">Estilo:</span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => setRulerMode('focus')}
                            className={`px-2 py-0.5 rounded font-semibold ${
                              rulerMode === 'focus'
                                ? 'bg-brand-primary text-white'
                                : 'bg-white text-gray-700 border border-gray-300'
                            }`}
                          >
                            Máscara
                          </button>
                          <button
                            onClick={() => setRulerMode('highlight')}
                            className={`px-2 py-0.5 rounded font-semibold ${
                              rulerMode === 'highlight'
                                ? 'bg-brand-primary text-white'
                                : 'bg-white text-gray-700 border border-gray-300'
                            }`}
                          >
                            Faixa
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Leitor de Voz (PT-BR) */}
                <div className="p-2.5 rounded-xl border border-brand-border bg-brand-surface-container-low space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold flex items-center gap-1.5 text-[#1b1c1c]">
                      <Volume2 size={14} className="text-brand-primary" />
                      Leitor de Voz (PT-BR)
                    </span>
                    <button
                      onClick={() => setSpokenAssistant(!spokenAssistant)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                        spokenAssistant
                          ? 'bg-brand-primary text-white'
                          : 'bg-white text-gray-700 border border-gray-300'
                      }`}
                      aria-label={spokenAssistant ? 'Desativar Leitor de Tela' : 'Ativar Leitor de Tela'}
                    >
                      {spokenAssistant ? 'Ativado' : 'Ativar'}
                    </button>
                  </div>

                  {spokenAssistant && (
                    <div className="flex flex-col gap-2 pt-1.5 border-t border-brand-border">
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="text-gray-500">Velocidade:</span>
                        <div className="flex gap-1">
                          {[
                            { label: 'Mais lenta', value: 0.75 },
                            { label: 'Padrão', value: 0.85 },
                            { label: 'Normal', value: 1 },
                          ].map((opt) => (
                            <button
                              key={opt.label}
                              onClick={() => setSpeechRate(opt.value)}
                              className={`px-2 py-0.5 rounded font-semibold ${
                                speechRate === opt.value
                                  ? 'bg-brand-primary text-white'
                                  : 'bg-white text-gray-700 border border-gray-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {ptVoices.length > 0 && (
                        <div className="flex flex-col gap-1 text-[11px]">
                          <span className="text-gray-500">Voz em Português:</span>
                          <select
                            value={selectedVoiceURI}
                            onChange={(e) => setSelectedVoiceURI(e.target.value)}
                            className="w-full px-2 py-1 rounded-md border border-gray-300 bg-white text-gray-700 text-[11px]"
                            aria-label="Selecionar voz em português"
                          >
                            {ptVoices.map((v) => (
                              <option key={v.voiceURI} value={v.voiceURI}>
                                {v.name} ({v.lang})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
