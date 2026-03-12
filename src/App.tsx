import { useState, useEffect, useRef, useCallback } from 'react';
import { Skull, Heart, Shield, Zap, Terminal as TerminalIcon, AlertTriangle, Play, Package, TreePine } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// ============================================================
// WEB AUDIO API — Synthesized 8-Bit Sound Engine
// ============================================================
class SynthAudio {
  private ctx: AudioContext | null = null;
  private bgmInterval: any = null;
  private bgmPlaying = false;

  private getCtx(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // --- Helper: play a tone ---
  private playTone(freq: number, duration: number, type: OscillatorType = 'square', volume = 0.15, detune = 0) {
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  // --- Helper: noise burst ---
  private playNoise(duration: number, volume = 0.1) {
    const ctx = this.getCtx();
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  // === SFX Functions ===

  gunshot() {
    this.playNoise(0.15, 0.3);
    this.playTone(150, 0.1, 'sawtooth', 0.25);
    setTimeout(() => this.playTone(80, 0.08, 'square', 0.15), 50);
  }

  zombieGroan() {
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(60, ctx.currentTime + 0.6);
    osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 1.0);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.0);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1.0);
    // Add rumble
    this.playTone(45, 0.8, 'sine', 0.08);
  }

  hurt() {
    this.playTone(200, 0.08, 'square', 0.2);
    setTimeout(() => this.playTone(100, 0.15, 'square', 0.2), 80);
    setTimeout(() => this.playNoise(0.1, 0.15), 40);
  }

  win() {
    const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.3, 'square', 0.12), i * 150);
    });
    setTimeout(() => this.playTone(1047, 0.8, 'triangle', 0.1), 600);
  }

  lose() {
    const notes = [300, 250, 200, 150];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.4, 'sawtooth', 0.1), i * 200);
    });
    setTimeout(() => this.playTone(80, 1.5, 'sine', 0.08), 800);
  }

  loot() {
    this.playTone(880, 0.1, 'square', 0.1);
    setTimeout(() => this.playTone(1100, 0.1, 'square', 0.1), 100);
    setTimeout(() => this.playTone(1320, 0.2, 'square', 0.1), 200);
  }

  // === BGM ===
  startBGM() {
    if (this.bgmPlaying) return;
    this.bgmPlaying = true;

    const pattern = [
      // bar 1
      { freq: 130, dur: 0.12 }, { freq: 0, dur: 0.13 },
      { freq: 165, dur: 0.12 }, { freq: 0, dur: 0.13 },
      { freq: 196, dur: 0.12 }, { freq: 0, dur: 0.13 },
      { freq: 165, dur: 0.12 }, { freq: 0, dur: 0.13 },
      // bar 2
      { freq: 147, dur: 0.12 }, { freq: 0, dur: 0.13 },
      { freq: 175, dur: 0.12 }, { freq: 0, dur: 0.13 },
      { freq: 220, dur: 0.12 }, { freq: 0, dur: 0.13 },
      { freq: 175, dur: 0.12 }, { freq: 0, dur: 0.13 },
    ];

    let noteIndex = 0;
    const playNext = () => {
      if (!this.bgmPlaying) return;
      const note = pattern[noteIndex % pattern.length];
      if (note.freq > 0) {
        this.playTone(note.freq, note.dur, 'square', 0.06);
        // bass layer
        this.playTone(note.freq / 2, note.dur, 'triangle', 0.04);
      }
      noteIndex++;
    };

    playNext();
    this.bgmInterval = setInterval(playNext, 250);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

// Singleton audio engine
const audioEngine = new SynthAudio();

// --- Database Pertanyaan ---
const BEGINNER_QUESTIONS = [
  { question: "The survivors need food, water, and ___.", options: ["to sleep", "shelter", "sleeping"], correct: 1 },
  { question: "I ___ a zombie behind that car yesterday.", options: ["see", "saw", "seen"], correct: 1 },
  { question: "There ___ many monsters in this city.", options: ["is", "are", "am"], correct: 1 },
  { question: "We must run ___ than the zombies.", options: ["fast", "faster", "fastest"], correct: 1 },
  { question: "She ___ have any bullets left.", options: ["don't", "doesn't", "isn't"], correct: 1 },
  { question: "Look! A group of zombies ___ coming.", options: ["is", "are", "be"], correct: 0 },
  { question: "You should ___ quiet in the dark.", options: ["stay", "stays", "staying"], correct: 0 },
  { question: "He ___ the door before the zombie arrived.", options: ["lock", "locked", "locking"], correct: 1 },
  { question: "We found ___ old map in the basement.", options: ["a", "an", "the"], correct: 1 },
  { question: "They ___ been walking for hours.", options: ["has", "have", "is"], correct: 1 },
];

const INTERMEDIATE_QUESTIONS = [
  { question: "Not only ___ the virus spread quickly, but it also mutated.", options: ["did", "does", "is"], correct: 0 },
  { question: "If we ___ more ammo, we would have survived longer.", options: ["have", "had", "has"], correct: 1 },
  { question: "The cure, ___ was developed in secret, is lost.", options: ["who", "which", "whose"], correct: 1 },
  { question: "By the time we arrive, they ___ for three days.", options: ["will wait", "will have waited", "are waiting"], correct: 1 },
  { question: "The commander insisted that everyone ___ the perimeter.", options: ["guards", "guard", "guarded"], correct: 1 },
  { question: "Hardly ___ the sun set when the screaming started.", options: ["had", "did", "was"], correct: 0 },
  { question: "The survivors are used to ___ in harsh conditions.", options: ["live", "living", "lived"], correct: 1 },
  { question: "Neither the food nor the water ___ safe to consume.", options: ["is", "are", "be"], correct: 0 },
  { question: "I'd rather you ___ the noise down.", options: ["keep", "kept", "keeping"], correct: 1 },
  { question: "The more we travel, ___ it becomes.", options: ["dangerous", "the more dangerous", "dangerously"], correct: 1 },
];

type GameState = 'START' | 'EXPLORING' | 'ENCOUNTER' | 'LOOT' | 'SAFE' | 'GAME_OVER' | 'WIN';

export default function App() {
  // --- State Management ---
  const [hp, setHp] = useState(3);
  const [step, setStep] = useState(0);
  const [gameState, setGameState] = useState<GameState>('START');
  const [logs, setLogs] = useState<string[]>(["SYSTEM INITIALIZED...", "WELCOME TO THE WASTELAND."]);
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [timer, setTimer] = useState(14);
  const [isFlashing, setIsFlashing] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [isRunner, setIsRunner] = useState(false);
  const [combatAnim, setCombatAnim] = useState<'IDLE' | 'SHOOT' | 'LUNGE' | 'KNOCKBACK'>('IDLE');
  const [damagePopup, setDamagePopup] = useState<{ text: string; color: string } | null>(null);

  const MAX_STEPS = 15;
  const MAX_HP = 3;

  // --- Helper: Add Log ---
  const addLog = useCallback((msg: string) => {
    setLogs(prev => [...prev.slice(-10), `> ${msg}`]);
  }, []);

  // --- Helper: Show Damage Popup ---
  const showPopup = (text: string, color: string) => {
    setDamagePopup({ text, color });
    setTimeout(() => setDamagePopup(null), 1200);
  };

  // --- Logic: Game Over / Win Check ---
  useEffect(() => {
    if (hp <= 0) {
      setGameState('GAME_OVER');
      audioEngine.lose();
      audioEngine.stopBGM();
      addLog("CRITICAL FAILURE: VITAL SIGNS LOST.");
    }
  }, [hp, addLog]);

  useEffect(() => {
    if (step >= MAX_STEPS && gameState !== 'WIN') {
      setGameState('WIN');
      audioEngine.win();
      audioEngine.stopBGM();
      addLog("SAFE ZONE REACHED. MISSION ACCOMPLISHED.");
    }
  }, [step, gameState, addLog]);

  // --- Logic: Timer ---
  useEffect(() => {
    let interval: any;
    if (gameState === 'ENCOUNTER' && timer > 0 && !answered) {
      interval = setInterval(() => {
        setTimer(t => t - 1);
      }, 1000);
    } else if (timer === 0 && gameState === 'ENCOUNTER' && !answered) {
      handleWrongAnswer("TIME EXPIRED!");
    }
    return () => clearInterval(interval);
  }, [gameState, timer, answered]);

  // --- Logic: Pengacak Event ---
  const nextStep = () => {
    if (step >= MAX_STEPS) return;
    audioEngine.startBGM();

    const newStep = step + 1;
    setStep(newStep);
    
    const rand = Math.random();
    if (rand < 0.3) {
      setGameState('SAFE');
      addLog(`STEP ${newStep}: Area looks clear. No movement detected.`);
    } else if (rand < 0.5) {
      setGameState('LOOT');
      addLog(`STEP ${newStep}: Found an abandoned medical kit!`);
      audioEngine.loot();
      if (hp < MAX_HP) {
        setHp(h => h + 1);
        addLog("HP RESTORED (+1)");
        showPopup("+1 HP", "#00ff41");
      } else {
        addLog("HP ALREADY AT MAXIMUM.");
      }
    } else {
      startEncounter(newStep);
    }
  };

  const startEncounter = (currentStep: number) => {
    setGameState('ENCOUNTER');
    setAnswered(false);
    setCombatAnim('IDLE');
    
    const runnerRand = Math.random();
    const isRunnerZombie = runnerRand < 0.1;
    setIsRunner(isRunnerZombie);
    setTimer(isRunnerZombie ? 7 : 14);
    
    audioEngine.zombieGroan();
    addLog(`STEP ${currentStep}: WARNING! ${isRunnerZombie ? 'RUNNER ZOMBIE' : 'ZOMBIE'} ENCOUNTER!`);
    
    const bank = currentStep <= 7 ? BEGINNER_QUESTIONS : INTERMEDIATE_QUESTIONS;
    const q = bank[Math.floor(Math.random() * bank.length)];
    setCurrentQuestion(q);
  };

  // --- Logic: Evaluasi Jawaban ---
  const handleAnswer = (index: number) => {
    if (answered) return;
    setAnswered(true);

    if (index === currentQuestion.correct) {
      setCombatAnim('SHOOT');
      audioEngine.gunshot();
      addLog("TARGET NEUTRALIZED. PROCEEDING...");
      
      setTimeout(() => setCombatAnim('KNOCKBACK'), 100);
      
      setTimeout(() => {
        setGameState('EXPLORING');
      }, 1200);
    } else {
      handleWrongAnswer("INCORRECT ACTION!");
    }
  };

  const handleWrongAnswer = (reason: string) => {
    setAnswered(true);
    setCombatAnim('LUNGE');
    setIsFlashing(true);
    setIsShaking(true);
    setHp(h => h - 1);
    audioEngine.hurt();
    addLog(`${reason} YOU TOOK DAMAGE! (-1 HP)`);
    showPopup("-1 HP", "#ff0000");
    
    setTimeout(() => {
      setIsFlashing(false);
      setIsShaking(false);
      if (hp > 1) {
        setGameState('EXPLORING');
      }
    }, 1500);
  };

  const resetGame = () => {
    setHp(MAX_HP);
    setStep(0);
    setGameState('START');
    setLogs(["SYSTEM REBOOTED...", "READY FOR DEPLOYMENT."]);
    audioEngine.stopBGM();
  };

  // --- HP bar color ---
  const hpColor = hp === 3 ? 'text-green-400' : hp === 2 ? 'text-yellow-400' : 'text-red-500';

  return (
    <div className={`min-h-screen crt flex flex-col items-center justify-center p-4 ${isFlashing ? 'damage-flash' : ''} ${isShaking ? 'screen-shake' : ''}`}>
      
      {/* Game Viewport */}
      <div className={`w-full max-w-2xl h-[600px] border-4 border-[#00ff41] relative overflow-hidden flex flex-col ${gameState === 'WIN' ? 'bg-safe' : 'bg-ruins'}`}>
        
        {/* Background environment details */}
        {gameState !== 'WIN' && (
          <>
            <div className="debris" />
            <div className="debris-2" />
            <div className="city-silhouette" />
          </>
        )}

        {/* Damage/Heal Popup */}
        <AnimatePresence>
          {damagePopup && (
            <motion.div
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -60, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1 }}
              className="absolute top-1/3 left-1/2 -translate-x-1/2 z-50 font-black text-3xl pointer-events-none"
              style={{ color: damagePopup.color, textShadow: '0 0 10px currentColor' }}
            >
              {damagePopup.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Characters Layer */}
        <div className="flex-grow relative">
          {/* State indicators */}
          {gameState === 'LOOT' && (
            <motion.div 
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="absolute top-1/3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
            >
              <Package className="w-10 h-10 text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
              <span className="text-yellow-400 text-xs font-bold animate-pulse">SUPPLY FOUND</span>
            </motion.div>
          )}
          {gameState === 'SAFE' && (
            <motion.div 
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="absolute top-1/3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
            >
              <TreePine className="w-10 h-10 text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,0.8)]" />
              <span className="text-green-500 text-xs font-bold">AREA CLEAR</span>
            </motion.div>
          )}

          {/* Player Character */}
          {(gameState === 'EXPLORING' || gameState === 'ENCOUNTER' || gameState === 'SAFE' || gameState === 'LOOT') && (
            <div className={`pixel-character player-sprite absolute bottom-10 left-10`}>
              <div className="player-helmet" />
              <div className="player-head">
                <div className="player-eye" />
              </div>
              <div className="player-body">
                <div className="player-vest" />
              </div>
              <div className="player-legs" />
              <div className="player-arm" />
              <div className="player-gun" />
              {combatAnim === 'SHOOT' && (
                <>
                  <div className="muzzle-flash" />
                  <div className="bullet-trail" />
                </>
              )}
            </div>
          )}

          {/* Zombie Character */}
          {gameState === 'ENCOUNTER' && (
            <div className={`pixel-character zombie-sprite absolute bottom-10 right-10 ${isRunner ? 'runner-zombie' : ''} ${combatAnim === 'KNOCKBACK' ? 'zombie-knockback' : ''} ${combatAnim === 'LUNGE' ? 'zombie-lunge' : ''}`}>
              <div className="zombie-head">
                <div className="zombie-eye" />
                <div className="zombie-eye zombie-eye-right" />
                <div className="zombie-mouth" />
              </div>
              <div className="zombie-body">
                <div className="zombie-wound" />
              </div>
              <div className="zombie-legs" />
              <div className="zombie-arm" />
              <div className="zombie-arm-left" />
              {combatAnim === 'KNOCKBACK' && <div className="blood-splatter" />}
            </div>
          )}
        </div>

        {/* HUD Overlay */}
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none">
          <div className="hud-box p-3 rounded-sm pointer-events-auto">
            <div className={`flex items-center gap-2 font-black ${hpColor}`}>
              <Heart className={`w-5 h-5 ${hp > 0 ? 'animate-pulse' : ''}`} style={{ fill: 'currentColor' }} />
              <span>HP: {hp}/{MAX_HP}</span>
              {/* HP bar */}
              <div className="flex gap-0.5 ml-1">
                {[...Array(MAX_HP)].map((_, i) => (
                  <div key={i} className={`w-3 h-2 border border-current ${i < hp ? 'bg-current' : 'bg-transparent'}`} />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 text-yellow-500 font-black mt-1">
              <Zap className="w-5 h-5 fill-yellow-500" />
              <span>STEP: {step}/{MAX_STEPS}</span>
            </div>
            {/* Progress bar */}
            <div className="w-full h-1.5 bg-gray-800 mt-1 border border-[#00ff41]/30">
              <div 
                className="h-full bg-[#00ff41] transition-all duration-500"
                style={{ width: `${(step / MAX_STEPS) * 100}%` }}
              />
            </div>
          </div>
          
          <div className="hud-box p-3 rounded-sm pointer-events-auto text-xs">
            <div className={step <= 7 ? 'text-green-400' : 'text-orange-400'}>
              {step <= 7 ? "◆ BEGINNER ZONE" : "◆ INTERMEDIATE ZONE"}
            </div>
            {gameState === 'ENCOUNTER' && isRunner && (
              <div className="text-red-500 font-black animate-pulse mt-1">⚡ RUNNER!</div>
            )}
          </div>
        </div>

        {/* Bottom Panel (Logs & Actions) */}
        <div className="hud-box m-4 p-4 flex flex-col gap-4 relative z-10">
          
          {/* Logs */}
          <div className="h-24 overflow-y-auto font-mono text-xs space-y-1 opacity-80 border-b border-[#00ff41]/30 pb-2 log-container">
            <AnimatePresence mode="popLayout">
              {logs.map((log, i) => (
                <motion.div key={`${log}-${i}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
                  {log}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Actions */}
          <div className="min-h-[160px] flex flex-col items-center justify-center">
            {gameState === 'START' && (
              <motion.div className="text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <h1 className="text-4xl font-black mb-2 tracking-tighter text-[#00ff41] glitch-text">DEAD TERMINAL</h1>
                <p className="text-xs opacity-50 mb-4">Language Survival RPG</p>
                <button 
                  onClick={() => { setGameState('EXPLORING'); nextStep(); }}
                  className="px-8 py-3 bg-[#00ff41] text-black font-black hover:scale-105 transition-transform flex items-center gap-2 mx-auto start-btn"
                >
                  <Play className="fill-black w-5 h-5" /> START MISSION
                </button>
              </motion.div>
            )}

            {(gameState === 'EXPLORING' || gameState === 'SAFE' || gameState === 'LOOT') && (
              <motion.button 
                onClick={nextStep}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-10 py-4 border-4 border-[#00ff41] text-xl font-black hover:bg-[#00ff41] hover:text-black transition-all flex items-center gap-3"
              >
                <TerminalIcon /> CONTINUE JOURNEY
              </motion.button>
            )}

            {gameState === 'ENCOUNTER' && currentQuestion && (
              <motion.div className="w-full" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex justify-between items-center mb-2">
                  <div className={`font-black flex items-center gap-2 ${isRunner ? 'text-red-600 animate-pulse' : 'text-red-500'}`}>
                    <AlertTriangle className="w-4 h-4" />
                    {isRunner ? '⚡ RUNNER DETECTED!' : '☠ ZOMBIE ATTACK!'}
                  </div>
                  <div className={`text-xl font-black tabular-nums ${timer <= 3 ? 'text-red-500 animate-bounce' : timer <= 5 ? 'text-yellow-400' : 'text-[#00ff41]'}`}>
                    {timer}s
                  </div>
                </div>
                
                {/* Timer bar */}
                <div className="w-full h-1 bg-gray-800 mb-2">
                  <motion.div 
                    className={`h-full ${timer <= 3 ? 'bg-red-500' : timer <= 5 ? 'bg-yellow-400' : 'bg-[#00ff41]'}`}
                    initial={{ width: '100%' }}
                    animate={{ width: `${(timer / (isRunner ? 7 : 14)) * 100}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>

                <p className="text-sm mb-3 font-bold bg-[#00ff41]/10 p-2 border-l-4 border-[#00ff41]">
                  {currentQuestion.question}
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {currentQuestion.options.map((opt: string, i: number) => (
                    <motion.button
                      key={i}
                      disabled={answered}
                      onClick={() => handleAnswer(i)}
                      whileHover={!answered ? { scale: 1.02 } : {}}
                      whileTap={!answered ? { scale: 0.98 } : {}}
                      className={`p-2 border-2 border-[#00ff41] text-xs font-bold text-left transition-all ${
                        answered && i === currentQuestion.correct ? 'bg-[#00ff41] text-black' : 
                        answered && i !== currentQuestion.correct ? 'opacity-30' : 'hover:bg-[#00ff41]/20'
                      }`}
                    >
                      {String.fromCharCode(65 + i)}. {opt}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}

            {gameState === 'GAME_OVER' && (
              <motion.div className="text-center" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <Skull className="w-12 h-12 text-red-600 mx-auto mb-2 animate-pulse" />
                <h2 className="text-2xl font-black text-red-600 mb-4">MISSION FAILED</h2>
                <p className="text-xs text-red-400 mb-3 opacity-60">Survived {step} steps</p>
                <button onClick={resetGame} className="px-6 py-2 border-2 border-red-600 text-red-600 font-bold hover:bg-red-600 hover:text-black transition-all">
                  REBOOT SYSTEM
                </button>
              </motion.div>
            )}

            {gameState === 'WIN' && (
              <motion.div className="text-center" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <Shield className="w-12 h-12 text-blue-400 mx-auto mb-2" />
                <h2 className="text-2xl font-black text-blue-400 mb-4">SAFE ZONE SECURED</h2>
                <p className="text-xs text-blue-300 mb-3 opacity-60">All {MAX_STEPS} steps completed! HP: {hp}/{MAX_HP}</p>
                <button onClick={resetGame} className="px-6 py-2 border-2 border-blue-400 text-blue-400 font-bold hover:bg-blue-400 hover:text-black transition-all">
                  NEW MISSION
                </button>
              </motion.div>
            )}
          </div>
        </div>

        {/* CRT Scanline Effect — pure CSS, no external URL */}
        <div className="scanline-overlay" />
      </div>
      
      <div className="mt-4 text-[10px] opacity-30 uppercase tracking-[0.3em]">
        Hardware: Terminal-X // Audio: 8-Bit Synth Engine // Status: Online
      </div>
    </div>
  );
}
