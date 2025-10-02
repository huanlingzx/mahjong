// app/page.js
"use client";

import { useReducer, useState, useMemo, useRef } from 'react';
import ScoringConfig from '@/components/ScoringConfig';
import PlayerSetup from '@/components/PlayerSetup';
import RoundInputForm from '@/components/RoundInputForm';
import ScoreSummary from '@/components/ScoreSummary';
import AnalyticsPage from '@/components/AnalyticsPage';
import { Button } from '@/components/ui/button';
import { importJson, exportJson } from '@/lib/utils';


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
  const fileInputRef = useRef(null); // 用于触发文件选择

  const activePlayers = useMemo(() => players.filter(p => p.name.trim() !== ''), [players]);
  const currentRoundNum = rounds.length + 1;

  const updatePlayerPermanentConfig = (playerId, key, value) => {
    setPlayers(prevPlayers => prevPlayers.map(p => 
        p.id === playerId ? { ...p, [key]: value } : p
    ));
  };

  
  // --- 导入处理逻辑 ---
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const importedData = await importJson(file);
        
        if (importedData.rounds && importedData.players) {
            // 导入成功，更新状态
            setPlayers(importedData.players);
            // 重置 reducer 状态
            importedData.rounds.forEach(round => dispatchRounds({ type: 'ADD_ROUND', payload: round }));
            
            // 假设导入的数据是完整的，直接设置配置和设置完成
            setIsConfigComplete(true);
            setIsSetupComplete(true);
            setView('scoring');
            alert("数据导入成功！");
        } else {
            throw new Error("导入文件结构不正确，缺少 'rounds' 或 'players' 字段。");
        }
    } catch (error) {
        console.error("导入错误:", error);
        alert(`数据导入失败: ${error.message}`);
    }
    // 清空文件输入，以便下次可以再次选择相同文件
    event.target.value = null; 
  };
  // ----------------------

  // 1. 计分配置
  if (!isConfigComplete) {
    return (
      <div className="container mx-auto p-4 pt-10">
        <h1 className="text-3xl font-bold mb-6 text-center">麻将计分系统 - 基础配置</h1>
        <ScoringConfig setIsConfigComplete={setIsConfigComplete} />
        {/* 导入按钮放在这里，用于恢复之前的会话 */}
        <div className="mt-8 text-center">
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".json" 
                style={{ display: 'none' }}
            />
            <Button onClick={handleImportClick} variant="outline">
                导入历史数据 (JSON)
            </Button>
        </div>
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
