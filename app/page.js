// app/page.js
"use client";

import { useReducer, useState, useMemo } from 'react';
import ScoringConfig from '@/components/ScoringConfig';
import PlayerSetup from '@/components/PlayerSetup';
import RoundInputForm from '@/components/RoundInputForm';
import ScoreSummary from '@/components/ScoreSummary';
import AnalyticsPage from '@/components/AnalyticsPage';
import { Button } from '@/components/ui/button';


const roundsReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_ROUND':
      return [...state, action.payload];
    default:
      return state;
  }
};

const initialPlayers = [
  { id: 'p1', name: 'A', isPermanentDouble: false },
  { id: 'p2', name: 'B', isPermanentDouble: false },
  { id: 'p3', name: 'C', isPermanentDouble: false },
  { id: 'p4', name: 'D', isPermanentDouble: false },
];


export default function HomePage() {
  const [isConfigComplete, setIsConfigComplete] = useState(false);
  const [players, setPlayers] = useState(initialPlayers);
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [rounds, dispatchRounds] = useReducer(roundsReducer, []);
  
  // NEW state for navigation
  const [view, setView] = useState('scoring'); // 'scoring' | 'analytics'

  const activePlayers = useMemo(() => players.filter(p => p.name.trim() !== ''), [players]);
  const currentRoundNum = rounds.length + 1;

  const updatePlayerPermanentConfig = (playerId, key, value) => {
    setPlayers(prevPlayers => prevPlayers.map(p => 
        p.id === playerId ? { ...p, [key]: value } : p
    ));
  };

  // 1. 计分配置
  if (!isConfigComplete) {
    return (
      <div className="container mx-auto p-4 pt-10">
        <h1 className="text-3xl font-bold mb-6 text-center">麻将计分系统 - 基础配置</h1>
        <ScoringConfig setIsConfigComplete={setIsConfigComplete} />
      </div>
    );
  }

  // 2. 玩家设置
  if (!isSetupComplete) {
    return (
      <div className="container mx-auto p-4 pt-10">
        <h1 className="text-3xl font-bold mb-6 text-center">麻将计分系统 - 玩家设置</h1>
        <PlayerSetup 
          players={players} 
          setPlayers={setPlayers} 
          setIsSetupComplete={setIsSetupComplete} 
        />
      </div>
    );
  }
  
  // 3. 数据分析页面
  if (view === 'analytics') {
      return (
          <AnalyticsPage 
              rounds={rounds} 
              players={activePlayers} 
              onBack={() => setView('scoring')} 
          />
      );
  }

  // 4. 计分主界面
  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-extrabold">
          麻将计分系统
          <span className="block text-sm font-light mt-1 text-gray-500">当前玩家: {activePlayers.map(p => p.name).join(', ')}</span>
        </h1>
        {rounds.length > 0 && (
            <Button onClick={() => setView('analytics')} variant="secondary">
                查看数据分析
            </Button>
        )}
      </div>
      
      <RoundInputForm
        players={activePlayers}
        roundNum={currentRoundNum}
        dispatchRounds={dispatchRounds}
        // 传递更新函数
        updatePlayerPermanentConfig={updatePlayerPermanentConfig} 
      />
      
      {rounds.length > 0 && (
        <ScoreSummary rounds={rounds} players={activePlayers} />
      )}
    </div>
  );
}
