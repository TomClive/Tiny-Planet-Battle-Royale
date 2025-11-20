import React, { useEffect, useState, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { GameScene } from './components/GameScene';
import { PlayerState, Collectible, BattleState } from './types';
import { Vector3, Quaternion, Matrix4 } from 'three';
import { generateBotPersonality, generateCombatCommentary } from './services/geminiService';
import { audioService } from './services/audioService';
import { onPlayerJoin, insertCoin, isHost, myPlayer, setState, getState } from 'playroomkit';

const PLANET_RADIUS = 25;

// Leaderboard Component
const Leaderboard = ({ players }: { players: PlayerState[] }) => {
  const sorted = [...players].sort((a, b) => b.level - a.level).slice(0, 5);
  return (
    <div className="absolute top-4 right-4 bg-slate-900/80 border border-white/20 p-4 rounded-lg shadow-xl z-10 min-w-[200px]">
      <h3 className="text-yellow-400 text-xs font-bold mb-2 tracking-wider border-b border-white/10 pb-1 pixel-font">LEADERBOARD</h3>
      <ul className="space-y-2">
        {sorted.map((p, i) => (
          <li key={p.id} className={`flex justify-between items-center text-sm ${p.isDead ? 'opacity-50 grayscale' : ''}`}>
             <div className="flex items-center gap-2">
                <span className="text-gray-400 font-mono w-3">{i+1}</span>
                <span className="font-bold text-white truncate max-w-[100px]">{p.name}</span>
                {p.isBot && <span className="text-[8px] bg-white/10 px-1 rounded text-gray-300">BOT</span>}
             </div>
             <span className="text-cyan-400 font-mono">{p.level.toFixed(1)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

// Initial Help Screen
const Instructions = ({ onClose }: { onClose: () => void }) => (
  <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center text-white p-4 animate-fade-in">
    <div className="bg-slate-800 p-8 rounded-xl border-2 border-blue-500 max-w-lg w-full text-center shadow-2xl">
      <h1 className="text-3xl pixel-font text-yellow-400 mb-6">TINY PLANET BATTLE ROYALE</h1>
      
      <div className="space-y-4 text-left mb-8 font-sans">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-2 rounded">💎</div>
          <p>Collect crystals to <strong>Level Up</strong> and grow bigger.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-red-600 p-2 rounded">🤖</div>
          <p>Touch smaller bots to fight. <strong>Combat is a Dice Roll!</strong></p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-green-600 p-2 rounded">🕹️</div>
          <p><strong>WASD</strong> to Move, <strong>SPACE</strong> to Jump.</p>
        </div>
      </div>

      <button 
        onClick={() => {
            audioService.resume();
            audioService.playCollect();
            onClose();
        }}
        className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 px-8 rounded pixel-font text-xl transition-transform hover:scale-105"
      >
        START BATTLE
      </button>
    </div>
  </div>
);

// Battle Overlay UI
const BattleOverlay = ({ battle, myId }: { battle: BattleState, myId: string }) => {
  const isP1 = myId === battle.player1Id;
  const isP2 = myId === battle.player2Id;

  const p1CurrentRaw = battle.rollsP1.reduce((a, b) => a + b, 0);
  const p2CurrentRaw = battle.rollsP2.reduce((a, b) => a + b, 0);
  
  const p1CurrentTotal = (p1CurrentRaw * battle.player1Level).toFixed(1);
  const p2CurrentTotal = (p2CurrentRaw * battle.player2Level).toFixed(1);

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/70 z-40 animate-fade-in">
      <div className="bg-slate-900/90 border-4 border-yellow-500 p-6 rounded-xl shadow-2xl max-w-2xl w-full mx-4 transform transition-all scale-100">
        <div className="text-center mb-6">
          <h2 className="text-4xl pixel-font text-white text-stroke animate-pulse">BATTLE!</h2>
          <p className="text-gray-400 text-sm mt-2">Rolling 3 Dice...</p>
        </div>

        <div className="flex justify-between items-center gap-4">
          {/* Player 1 */}
          <div className={`flex-1 text-center p-4 rounded-lg ${isP1 ? 'bg-blue-900/50 ring-2 ring-blue-500' : 'bg-slate-800'}`}>
             <div className="text-2xl font-bold text-blue-400 mb-1 truncate">{battle.player1Name}</div>
             <div className="text-xs text-gray-400 mb-4">Level {battle.player1Level.toFixed(1)}</div>
             
             <div className="flex justify-center gap-2 mb-4 h-12">
                {[0,1,2].map(i => (
                    <div key={i} className={`w-10 h-10 flex items-center justify-center rounded border-2 
                        ${battle.rollsP1[i] ? 'bg-white text-black border-white' : 'bg-slate-700 border-slate-600'}`}>
                        {battle.rollsP1[i] || '?'}
                    </div>
                ))}
             </div>
             <div className="text-3xl font-mono text-white">{p1CurrentTotal}</div>
             <div className="text-[10px] text-gray-500 uppercase">Total Score</div>
          </div>

          <div className="text-yellow-500 font-bold text-2xl pixel-font">VS</div>

          {/* Player 2 */}
          <div className={`flex-1 text-center p-4 rounded-lg ${isP2 ? 'bg-red-900/50 ring-2 ring-red-500' : 'bg-slate-800'}`}>
             <div className="text-2xl font-bold text-red-400 mb-1 truncate">{battle.player2Name}</div>
             <div className="text-xs text-gray-400 mb-4">Level {battle.player2Level.toFixed(1)}</div>
             
             <div className="flex justify-center gap-2 mb-4 h-12">
                {[0,1,2].map(i => (
                    <div key={i} className={`w-10 h-10 flex items-center justify-center rounded border-2 
                        ${battle.rollsP2[i] ? 'bg-white text-black border-white' : 'bg-slate-700 border-slate-600'}`}>
                        {battle.rollsP2[i] || '?'}
                    </div>
                ))}
             </div>
             <div className="text-3xl font-mono text-white">{p2CurrentTotal}</div>
             <div className="text-[10px] text-gray-500 uppercase">Total Score</div>
          </div>
        </div>
        
        {battle.stage === 2 && (
           <div className="mt-6 text-center">
               <div className="text-2xl font-bold text-yellow-400 animate-bounce">
                   {Number(p1CurrentTotal) > Number(p2CurrentTotal) ? battle.player1Name : battle.player2Name} WINS!
               </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default function App() {
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [collectibles, setCollectibles] = useState<Collectible[]>([]);
  const [activeBattles, setActiveBattles] = useState<BattleState[]>([]);
  const [myId, setMyId] = useState<string>("");
  const [notifications, setNotifications] = useState<string[]>([]);
  const [showInstructions, setShowInstructions] = useState(true);
  const [isHostState, setIsHostState] = useState(false);

  // Physics & Logic Loop Refs
  const playerObjectsRef = useRef<any[]>([]);
  
  // Sound State
  const prevLevelRef = useRef<number>(1);
  const wasInBattleRef = useRef<boolean>(false);
  const battleStageRef = useRef<number>(0);

  const spawnCollectibles = (count: number) => {
    const newItems: Collectible[] = [];
    for (let i = 0; i < count; i++) {
      const vec = new Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5)
        .normalize()
        .multiplyScalar(PLANET_RADIUS + 0.5);
      newItems.push({
        id: Math.random().toString(36).substr(2, 9),
        position: [vec.x, vec.y, vec.z],
        value: 0.2
      });
    }
    return newItems;
  };

  const addBots = async () => {
    if (!isHost()) return;
    
    const existingBots = getState('cpu_bots') || [];
    const newBots = [];
    
    for(let i=0; i<3; i++) {
        const startPos = new Vector3(Math.random()-0.5, Math.random()-0.5, Math.random()-0.5).normalize().multiplyScalar(PLANET_RADIUS);
        const up = startPos.clone().normalize();
        const dummyFwd = new Vector3(1,0,0);
        const m = new Matrix4().lookAt(startPos, startPos.clone().add(dummyFwd), up);
        const q = new Quaternion().setFromRotationMatrix(m);

        const personality = await generateBotPersonality();

        newBots.push({
            id: `bot-${Date.now()}-${i}`,
            isBot: true,
            name: personality.name,
            taunt: personality.taunt,
            color: Math.floor(Math.random() * 16777215),
            level: 1,
            position: [startPos.x, startPos.y, startPos.z],
            quaternion: [q.x, q.y, q.z, q.w],
            isDead: false,
            targetDir: [Math.random(), Math.random(), Math.random()]
        });
    }
    setState('cpu_bots', [...existingBots, ...newBots], true);
  };

  // Init Playroom
  useEffect(() => {
    const startPlayroom = async () => {
      await insertCoin();
      
      const me = myPlayer();
      setMyId(me.id);
      setIsHostState(isHost());

      const personality = await generateBotPersonality();
      me.setState('name', personality.name);
      me.setState('taunt', personality.taunt);
      me.setState('level', 1);
      me.setState('isDead', false);
      
      if (isHost()) {
        const initialCollectibles = spawnCollectibles(80);
        setState('collectibles', initialCollectibles, true);
        setState('cpu_bots', [], true);
        setState('battles', [], true);
      }

      onPlayerJoin((state) => {
        playerObjectsRef.current.push(state);
        state.onQuit(() => {
             playerObjectsRef.current = playerObjectsRef.current.filter(p => p.id !== state.id);
        });
      });
    };

    startPlayroom();
  }, []);

  // HOST LOGIC LOOP
  useEffect(() => {
    const loop = setInterval(async () => {
        if (!isHost()) return;

        const humanPlayers = playerObjectsRef.current.map(p => ({
            id: p.id,
            obj: p,
            pos: new Vector3(p.getState('pos')?.x || 0, p.getState('pos')?.y || 10, p.getState('pos')?.z || 0),
            level: p.getState('level') || 1,
            isDead: p.getState('isDead') || false,
            name: p.getState('name'),
            isBot: false
        })).filter(p => !p.isDead);

        let bots = (getState('cpu_bots') as any[]) || [];
        let activeBots = bots.filter(b => !b.isDead);
        let currentBattles = (getState('battles') as BattleState[]) || [];
        
        let botsDirty = false;
        let battlesDirty = false;

        const battlingIds = new Set<string>();
        currentBattles.forEach(b => {
            battlingIds.add(b.player1Id);
            battlingIds.add(b.player2Id);
        });

        const now = Date.now();
        const keptBattles: BattleState[] = [];

        for(let battle of currentBattles) {
            if (now > battle.nextUpdate) {
                battlesDirty = true;
                
                // Simplified Stages:
                // 0: Started (Waiting)
                // 1: Rolled (Show results)
                // 2: Resolved
                
                if (battle.stage === 0) {
                    // Roll ALL dice at once
                    battle.rollsP1 = [
                        Math.floor(Math.random() * 6) + 1,
                        Math.floor(Math.random() * 6) + 1,
                        Math.floor(Math.random() * 6) + 1
                    ];
                    battle.rollsP2 = [
                         Math.floor(Math.random() * 6) + 1,
                         Math.floor(Math.random() * 6) + 1,
                         Math.floor(Math.random() * 6) + 1
                    ];
                    battle.stage = 1;
                    // Show dice for 2 seconds before resolving
                    battle.nextUpdate = now + 2000; 
                    keptBattles.push(battle);
                } else if (battle.stage === 1) {
                    battle.stage = 2; // Show Winner
                    battle.nextUpdate = now + 2000; // Show winner for 2 seconds then close
                    keptBattles.push(battle);
                } else {
                    // FINALIZE
                    const p1Score = battle.rollsP1.reduce((a,b)=>a+b,0) * battle.player1Level;
                    const p2Score = battle.rollsP2.reduce((a,b)=>a+b,0) * battle.player2Level;
                    
                    let winnerId, loserId;
                    if (p1Score === p2Score) {
                        if (Math.random() > 0.5) { winnerId = battle.player1Id; loserId = battle.player2Id; }
                        else { winnerId = battle.player2Id; loserId = battle.player1Id; }
                    } else {
                        winnerId = p1Score > p2Score ? battle.player1Id : battle.player2Id;
                        loserId = p1Score > p2Score ? battle.player2Id : battle.player1Id;
                    }

                    let winnerEnt = humanPlayers.find(p => p.id === winnerId) || activeBots.find(b => b.id === winnerId);
                    let loserEnt = humanPlayers.find(p => p.id === loserId) || activeBots.find(b => b.id === loserId);

                    if (winnerEnt && loserEnt) {
                        const bonus = loserEnt.level || 1;
                        if ((winnerEnt as any).isBot) {
                             const bIdx = bots.findIndex(b => b.id === winnerId);
                             if(bIdx!==-1) bots[bIdx].level += bonus;
                        } else {
                            (winnerEnt as any).obj.setState('level', (winnerEnt.level || 1) + bonus);
                        }

                        if ((loserEnt as any).isBot) {
                             const bIdx = bots.findIndex(b => b.id === loserId);
                             if(bIdx!==-1) bots[bIdx].isDead = true;
                        } else {
                            (loserEnt as any).obj.setState('isDead', true);
                        }
                        botsDirty = true;

                        generateCombatCommentary(
                            winnerEnt.name, 
                            loserEnt.name, 
                            `Final: ${Math.max(p1Score, p2Score).toFixed(1)} to ${Math.min(p1Score, p2Score).toFixed(1)}`
                        ).then(c => setState('lastComment', c, true));
                    }
                }
            } else {
                keptBattles.push(battle);
            }
        }

        if (battlesDirty) {
             setState('battles', keptBattles, true);
        }
        
        const activeBattleIds = new Set<string>();
        keptBattles.forEach(b => {
            activeBattleIds.add(b.player1Id);
            activeBattleIds.add(b.player2Id);
        });

        // Move Bots
        activeBots.forEach(bot => {
            if (activeBattleIds.has(bot.id)) return;

            const pos = new Vector3(...bot.position);
            const quat = new Quaternion(...bot.quaternion);
            const up = pos.clone().normalize();
            
            if (Math.random() < 0.05) {
                bot.targetDir = [Math.random()-0.5, Math.random()-0.5, Math.random()-0.5];
            }

            const moveSpeed = 0.05; 
            const forward = new Vector3(0,0,1).applyQuaternion(quat);
            const nextPos = pos.clone().add(forward.multiplyScalar(moveSpeed));
            nextPos.normalize().multiplyScalar(PLANET_RADIUS);
            
            const yawSpeed = 0.05;
            const turn = (Math.random() - 0.5) * yawSpeed;
            const qYaw = new Quaternion().setFromAxisAngle(up, turn);
            quat.premultiply(qYaw);

            const currentUp = new Vector3(0,1,0).applyQuaternion(quat);
            const qCorrect = new Quaternion().setFromUnitVectors(currentUp, nextPos.clone().normalize());
            quat.premultiply(qCorrect);

            bot.position = [nextPos.x, nextPos.y, nextPos.z];
            bot.quaternion = [quat.x, quat.y, quat.z, quat.w];
            botsDirty = true;
        });

        // Collectibles
        let currentCollectibles = getState('collectibles') as Collectible[] || [];
        let collChanged = false;
        const combinedEntities = [...humanPlayers, ...activeBots]; 
        const freeEntities = combinedEntities.filter(e => !activeBattleIds.has(e.id));

        freeEntities.forEach(ent => {
             const entPos = ent.isBot ? new Vector3(...ent.position) : ent.pos;
             
             for (let i = currentCollectibles.length - 1; i >= 0; i--) {
                 const c = currentCollectibles[i];
                 const cPos = new Vector3(...c.position);
                 if (entPos.distanceTo(cPos) < 2.0) { // Increased collection radius slightly
                     currentCollectibles.splice(i, 1);
                     collChanged = true;
                     
                     if (ent.isBot) {
                         const botIndex = bots.findIndex(b => b.id === ent.id);
                         if(botIndex !== -1) {
                             bots[botIndex].level = parseFloat((bots[botIndex].level + c.value).toFixed(1));
                             botsDirty = true;
                         }
                     } else {
                         const newLvl = parseFloat((ent.level + c.value).toFixed(1));
                         ent.obj.setState('level', newLvl);
                     }
                 }
             }
        });

        if (collChanged) {
             if (currentCollectibles.length < 80) {
                 currentCollectibles.push(...spawnCollectibles(20));
             }
             setState('collectibles', currentCollectibles, true);
        }

        // Start New Battles
        for (let i = 0; i < freeEntities.length; i++) {
            for (let j = i + 1; j < freeEntities.length; j++) {
                const e1 = freeEntities[i];
                const e2 = freeEntities[j];
                
                if (activeBattleIds.has(e1.id) || activeBattleIds.has(e2.id)) continue;

                const p1 = e1.isBot ? new Vector3(...e1.position) : e1.pos;
                const p2 = e2.isBot ? new Vector3(...e2.position) : e2.pos;

                const size1 = 1 + (e1.level - 1) * 0.3;
                const size2 = 1 + (e2.level - 1) * 0.3;
                const fightDist = (size1 + size2) * 0.5 * 0.8;

                if (p1.distanceTo(p2) < fightDist) {
                    const newBattle: BattleState = {
                        id: `battle-${Date.now()}`,
                        player1Id: e1.id,
                        player2Id: e2.id,
                        player1Name: e1.name,
                        player2Name: e2.name,
                        player1Level: e1.level,
                        player2Level: e2.level,
                        stage: 0,
                        rollsP1: [],
                        rollsP2: [],
                        nextUpdate: Date.now() + 1000 
                    };
                    keptBattles.push(newBattle);
                    activeBattleIds.add(e1.id);
                    activeBattleIds.add(e2.id);
                    setState('battles', keptBattles, true);
                }
            }
        }

        if (botsDirty) {
            setState('cpu_bots', bots, true);
        }

    }, 50);

    return () => clearInterval(loop);
  }, []);

  // RENDER LOOP & SOUNDS
  useEffect(() => {
    let frameId = 0;
    const tick = () => {
        const humanStates = playerObjectsRef.current.map(p => ({
            id: p.id,
            color: p.getProfile().color.hex || '#ff0000',
            name: p.getState('name') || '...',
            level: p.getState('level') || 1,
            position: [p.getState('pos')?.x || 0, p.getState('pos')?.y || 10, p.getState('pos')?.z || 0] as [number,number,number],
            quaternion: [p.getState('quat')?.x || 0, p.getState('quat')?.y || 0, p.getState('quat')?.z || 0, p.getState('quat')?.w || 1] as [number,number,number,number],
            taunt: p.getState('taunt'),
            isDead: p.getState('isDead') || false,
            isBot: false
        }));

        const botStates = (getState('cpu_bots') as any[]) || [];
        const battles = (getState('battles') as BattleState[]) || [];
        const allPlayers = [...humanStates, ...botStates];
        
        setPlayers(allPlayers);
        setCollectibles(getState('collectibles') as Collectible[] || []);
        setActiveBattles(battles);

        // Sound & Local Logic
        const me = allPlayers.find(p => p.id === myId);
        const myBattle = battles.find(b => b.player1Id === myId || b.player2Id === myId);

        if (me) {
             // Level Up
             if (me.level > prevLevelRef.current) {
                 audioService.playCollect();
                 prevLevelRef.current = me.level;
             }
             
             // Battle Start
             const amInBattle = !!myBattle;
             if (amInBattle && !wasInBattleRef.current) {
                 audioService.playBattleStart();
             }
             wasInBattleRef.current = amInBattle;

             // Dice Roll Sound
             if (myBattle && myBattle.stage === 1 && battleStageRef.current === 0) {
                 audioService.playDiceRoll();
             }
             if (myBattle) battleStageRef.current = myBattle.stage;
             else battleStageRef.current = 0;
        }

        const comment = getState('lastComment');
        if (comment && typeof comment === 'string' && notifications[0] !== comment) {
            setNotifications(prev => [comment, ...prev].slice(0, 3));
        }
        
        frameId = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frameId);
  });

  const handleUpdateMyPlayer = (pos: Vector3, quat: Quaternion) => {
    const me = myPlayer();
    if (me) {
        me.setState('pos', { x: pos.x, y: pos.y, z: pos.z });
        me.setState('quat', { x: quat.x, y: quat.y, z: quat.z, w: quat.w });
    }
  };

  const myBattle = activeBattles.find(b => b.player1Id === myId || b.player2Id === myId);

  return (
    <div className="w-full h-screen bg-slate-900 relative overflow-hidden">
      {showInstructions && <Instructions onClose={() => setShowInstructions(false)} />}
      
      {myBattle && <BattleOverlay battle={myBattle} myId={myId} />}

      <Canvas shadows camera={{ position: [0, 10, 20], fov: 60 }}>
        <GameScene 
            myId={myId}
            players={players} 
            collectibles={collectibles}
            inBattle={!!myBattle}
            onUpdateMyPlayer={handleUpdateMyPlayer}
        />
      </Canvas>

      <Leaderboard players={players} />

      {/* HUD */}
      <div className="absolute top-0 left-0 w-full p-4 pointer-events-none z-10">
        <div className="flex justify-between items-start">
            <div>
                <h1 className="text-2xl md:text-3xl text-white pixel-font drop-shadow-lg text-stroke">Tiny Planet Battle Royale</h1>
                <p className="text-blue-300 text-xs md:text-sm font-mono mt-1">WASD to Move | SPACE to Jump</p>
                
                {isHostState && (
                    <button 
                        onClick={addBots}
                        className="mt-4 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-2 px-4 rounded pointer-events-auto shadow-lg border border-indigo-400"
                    >
                        + ADD AI BOTS
                    </button>
                )}
            </div>
            <div className="flex flex-col items-end space-y-2 max-w-xs pt-14">
                {notifications.map((note, i) => (
                    <div key={i} className="bg-slate-800/90 border-l-4 border-yellow-400 text-white px-3 py-2 rounded shadow-xl animate-slide-in text-xs">
                        <span className="text-yellow-400 mr-2">📢</span> {note}
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Death Screen */}
      {players.find(p => p.id === myId)?.isDead && (
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 bg-red-900/90 text-white px-8 py-4 rounded-lg border-2 border-red-500 shadow-2xl backdrop-blur-sm z-20">
            <h3 className="text-xl font-bold pixel-font text-center mb-1">DESTROYED</h3>
            <p className="text-xs opacity-80 text-center">Respawn not available in Battle Royale</p>
        </div>
      )}
    </div>
  );
}
