// components/RoundInputForm.jsx
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACTION_LABELS, BIG_HAND_SCORES, ACTION_MULTIPLIERS, calculateRoundScores } from '@/lib/scoringEngine';
import RoundResultDialog from './RoundResultDialog';


const ACTION_OPTIONS = Object.keys(ACTION_MULTIPLIERS).map(key => ({
  value: key,
  label: ACTION_LABELS[key]
}));

const getBigHandOptions = () => Object.keys(BIG_HAND_SCORES).map(key => ({
  value: key,
  label: ACTION_LABELS[key]
}));

const initialEvent = {
  type: 'RONG_HU',
  actorId: '',
  victimId: '', // 点炮/点杠受害者
  bigHands: [],
  isBackfired: false, // 是否杠冲
  huVictimId: '', // 杠冲时胡牌的玩家ID (即胡牌者)
};

export default function RoundInputForm({ players, roundNum, dispatchRounds, updatePlayerPermanentConfig }) {
  const playerIds = players.map(p => p.id);

  // 初始化 playerConfigs，继承默认加倍状态 (从 players prop 中获取)
  const initialPlayerConfigs = players.map(p => ({
    playerId: p.id,
    playerName: p.name,
    numRedDragons: 0,
    isDoubled: !!p.isPermanentDouble, 
  }));

  // 玩家配置状态 (红中, 加倍)
  const [playerConfigs, setPlayerConfigs] = useState(initialPlayerConfigs);

  // 计分事件状态
  const [events, setEvents] = useState([initialEvent]);
  const [isDraw, setIsDraw] = useState(false); // 是否流局
  const [error, setError] = useState('');
  
  // 结算弹窗状态
  const [dialogOpen, setDialogOpen] = useState(false);
  const [currentRoundResult, setCurrentRoundResult] = useState(null);
  const [currentRoundScores, setCurrentRoundScores] = useState(null);


  // 处理玩家配置修改
  const handleConfigChange = (id, key, value) => {
    setPlayerConfigs(prev => prev.map(p => 
      p.playerId === id ? { ...p, [key]: value } : p
    ));
  };

  // 处理默认加倍设置
  const handleDefaultDoubleChange = (id, checked) => {
    // 1. 更新顶层 players 状态 (实现永久性)
    updatePlayerPermanentConfig(id, 'isPermanentDouble', checked);
    
    // 2. 立即更新本局 playerConfigs 的 isDoubled 状态
    handleConfigChange(id, 'isDoubled', checked);
  };

  // 处理事件修改
  const handleEventChange = (index, key, value) => {
    const newEvents = [...events];
    newEvents[index] = { ...newEvents[index], [key]: value };
    
    if (key === 'type') {
      const isHu = value === 'RONG_HU' || value === 'ZI_MO';
      const isKong = value.includes('KONG');
      
      // 重置非点炮/点杠的 victimId
      if (!['RONG_HU', 'PUNG_KONG'].includes(value)) {
          newEvents[index].victimId = '';
      }
      
      newEvents[index].bigHands = isHu ? newEvents[index].bigHands : [];
      newEvents[index].isBackfired = isKong ? newEvents[index].isBackfired : false;
      newEvents[index].huVictimId = '';
    }
    
    // 如果设置了杠冲
    if (key === 'isBackfired') {
        if (value === true) {
            newEvents[index].type = newEvents[index].type.includes('KONG') ? newEvents[index].type : 'PUNG_KONG';
            // 保持 victimId (如果存在), 但清空 huVictimId
            newEvents[index].huVictimId = ''; 
        } else {
            newEvents[index].huVictimId = '';
        }
    }

    setEvents(newEvents);
  };

  const addEvent = () => {
    setEvents([...events, initialEvent]);
    setIsDraw(false);
  };

  const removeEvent = (index) => {
    setEvents(events.filter((_, i) => i !== index));
  };

  const handleBigHandToggle = (index, hand) => {
    const currentHands = events[index].bigHands;
    let newHands = [];

    if (currentHands.includes(hand)) {
      // 移除
      newHands = currentHands.filter(h => h !== hand);
    } else {
      // 添加
      newHands = [...currentHands, hand];
    }
    
    // --- 互斥逻辑检查 ---
    
    // 1. 碰碰胡 (ALL_PUNGS) 和 全求人 (ALL_IN_HAND) 互斥
    if (newHands.includes('ALL_PUNGS') && newHands.includes('ALL_IN_HAND')) {
        // 如果同时选择了，移除后选择的那个 (或直接阻止)
        alert("碰碰胡 和 全求人 互斥，请只选择一个。");
        return; 
    }

    // 2. 七对 (SEVEN_PAIRS) 与 碰碰胡/全求人 互斥
    if (newHands.includes('SEVEN_PAIRS')) {
        if (newHands.includes('ALL_PUNGS') || newHands.includes('ALL_IN_HAND')) {
            alert("七对 和 碰碰胡/全求人 互斥，请只选择一个。");
            return;
        }
    }
    
    handleEventChange(index, 'bigHands', newHands);
  };

  // 提交逻辑
  const handleSubmit = () => {
    setError('');
    
    if (isDraw) {
        const newRound = { roundId: roundNum, playerConfigs, events: [], isDraw: true };
        const scores = calculateRoundScores(newRound, playerIds);
        
        setCurrentRoundResult(newRound);
        setCurrentRoundScores(scores);
        setDialogOpen(true);
        
        dispatchRounds({ type: 'ADD_ROUND', payload: newRound });
        resetForm();
        return;
    }

    // 验证
    const isValid = events.every(event => {
      if (!event.actorId || !event.type) return false;
      
      // 检查点炮/点杠的受害者：只有在非杠冲的情况下才必须填写 victimId
      if ((event.type === 'RONG_HU' || event.type === 'PUNG_KONG') && !event.isBackfired && !event.victimId) return false;
      
      // 检查杠冲时的胡牌者：杠冲时必须填写 huVictimId
      if (event.isBackfired && !event.huVictimId) return false;
      
      // 检查点杠杠冲时，放杠者和胡牌者不能是同一个人
      if (event.type === 'PUNG_KONG' && event.isBackfired && event.victimId === event.huVictimId) return false;
      
      return true;
    });

    if (!isValid || events.length === 0) {
      setError("请完整填写所有得分事件信息，特别是受害者/胡牌者。");
      return;
    }

    const newRound = {
      roundId: roundNum,
      playerConfigs,
      events,
      isDraw: false,
    };

    const scores = calculateRoundScores(newRound, playerIds);
    setCurrentRoundResult(newRound);
    setCurrentRoundScores(scores);
    setDialogOpen(true);
    
    dispatchRounds({ type: 'ADD_ROUND', payload: newRound });
    
    resetForm();
  };
  
  // 重置表单时，需要使用最新的 players 状态来初始化配置
  const resetForm = () => {
    setEvents([initialEvent]);
    setIsDraw(false);
    
    // 重新从 players prop 中构建配置，以获取最新的 isPermanentDouble 状态
    const newInitialConfigs = players.map(p => ({
        playerId: p.id,
        playerName: p.name,
        numRedDragons: 0,
        isDoubled: !!p.isPermanentDouble, 
    }));
    setPlayerConfigs(newInitialConfigs);
  }

  return (
    <>
      <Card className="w-full mt-6">
        <CardHeader>
          <CardTitle>第 {roundNum} 局结果输入</CardTitle> {/* 移除 "2." */}
        </CardHeader>
        <CardContent className="space-y-8">
          
          {/* 流局选项 */}
          <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded border">
            <Checkbox
              id="is-draw"
              checked={isDraw}
              onCheckedChange={(checked) => { 
                  setIsDraw(checked); 
                  if (checked) {
                      setEvents([]); // 流局清空事件
                  } else {
                      setEvents([initialEvent]); // 非流局恢复初始事件
                  }
              }}
            />
            <label htmlFor="is-draw" className="text-base font-medium">
              本局为流局 (无人胡牌/杠，分数不变)
            </label>
          </div>
          
          {/* 玩家倍率配置 */}
          {!isDraw && (
            <>
              <h3 className="text-lg font-semibold border-b pb-2">本局玩家倍率设置 (红中 / 加倍)</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                {playerConfigs.map(p => {
                  const player = players.find(fp => fp.id === p.playerId) || {};
                  
                  return (
                    <div key={p.playerId} className="p-3 border rounded">
                      <p className="font-bold mb-2 truncate">{p.playerName}</p>
                      <div className="space-y-2">
                        {/* 红中数 */}
                        <div className="flex items-center justify-between">
                          <label className="text-xs">红中数:</label>
                          <Input
                            type="number"
                            min="0"
                            value={p.numRedDragons}
                            onChange={(e) => handleConfigChange(p.playerId, 'numRedDragons', parseInt(e.target.value) || 0)}
                            className="w-12 h-8 text-center text-xs"
                          />
                        </div>
                        
                        {/* 本局加倍 Checkbox */}
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            id={`double-${p.playerId}`}
                            checked={p.isDoubled}
                            onCheckedChange={(checked) => handleConfigChange(p.playerId, 'isDoubled', checked)}
                          />
                          <label htmlFor={`double-${p.playerId}`} className="text-xs">开局加倍 (本局)</label>
                        </div>
                        
                        {/* 默认加倍 Checkbox */}
                        <div className="flex items-center space-x-2 pt-1 border-t">
                          <Checkbox
                            id={`default-double-${p.playerId}`}
                            checked={!!player.isPermanentDouble}
                            onCheckedChange={(checked) => handleDefaultDoubleChange(p.playerId, checked)}
                          />
                          <label htmlFor={`default-double-${p.playerId}`} className="text-xs text-gray-600">
                            设为默认加倍
                          </label>
                        </div>

                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 得分事件 */}
              <h3 className="text-lg font-semibold border-b pb-2">本局得分事件</h3>
              
              {events.map((event, index) => {
                const isKong = event.type.includes('KONG');
                const isHu = event.type === 'RONG_HU' || event.type === 'ZI_MO';

                return (
                  <div key={index} className="p-4 border rounded-lg bg-gray-50 space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold">事件 {index + 1}</h4>
                      {events.length > 1 && (
                        <Button variant="destructive" size="sm" onClick={() => removeEvent(index)}>移除</Button>
                      )}
                    </div>

                    {/* 动作类型和行动者 */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Type */}
                      <Select onValueChange={(v) => handleEventChange(index, 'type', v)} value={event.type}>
                        <SelectTrigger>
                          <SelectValue placeholder="选择事件类型" />
                        </SelectTrigger>
                        <SelectContent>
                          {ACTION_OPTIONS.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      {/* Actor (赢家/杠者) */}
                      <Select onValueChange={(v) => handleEventChange(index, 'actorId', v)} value={event.actorId}>
                        <SelectTrigger>
                          <SelectValue placeholder="行动者 (赢家/杠者)" />
                        </SelectTrigger>
                        <SelectContent>
                          {players.map(p => (
                            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {/* 受害者/点炮者 - 仅点炮/点杠需要 */}
                      {(event.type === 'RONG_HU' || event.type === 'PUNG_KONG') && (
                        <Select onValueChange={(v) => handleEventChange(index, 'victimId', v)} value={event.victimId}>
                          <SelectTrigger>
                            <SelectValue placeholder={(event.type === 'PUNG_KONG' ? '放杠者' : '点炮者')} />
                          </SelectTrigger>
                          <SelectContent>
                            {players.filter(p => p.id !== event.actorId).map(p => (
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* 杠冲选项及胡牌者选择 */}
                    {isKong && (
                      <div className="p-2 bg-yellow-100 rounded border space-y-2">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`backfire-${index}`}
                              checked={event.isBackfired}
                              onCheckedChange={(checked) => handleEventChange(index, 'isBackfired', checked)}
                            />
                            <label htmlFor={`backfire-${index}`} className="text-sm font-medium leading-none">
                              ⚠️ 杠冲: 杠后打出的第一张牌点炮了
                            </label>
                          </div>
                          
                          {event.isBackfired && (
                            <div className="flex items-center space-x-2 pl-6">
                              <label className="text-sm font-bold text-red-700">胡牌者:</label>
                              <Select onValueChange={(v) => {handleEventChange(index, 'huVictimId', v);}} value={event.huVictimId}>
                                <SelectTrigger className="w-[180px]">
                                  <SelectValue placeholder="选择胡牌者 (赢家)" />
                                </SelectTrigger>
                                <SelectContent>
                                  {players.filter(p => p.id !== event.actorId).map(p => (
                                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {(event.type === 'PUNG_KONG' && event.victimId === event.huVictimId) && (
                                  <span className="text-red-500 text-xs">放杠者和胡牌者不能是同一人!</span>
                              )}
                            </div>
                          )}
                      </div>
                    )}

                    {/* 大牌 (仅胡牌事件或杠冲) */}
                    {(isHu || event.isBackfired) && (
                      <div className="space-y-2 pt-2 border-t mt-3">
                        <p className="font-medium text-sm">大牌 (额外分数 - {isHu && !event.isBackfired ? '胡牌者' : '杠冲胡牌者'}):</p>
                        <div className="flex flex-wrap gap-2">
                          {getBigHandOptions().map(hand => (
                            <div key={hand.value} className="flex items-center space-x-2">
                              <Checkbox
                                id={`hand-${index}-${hand.value}`}
                                checked={event.bigHands.includes(hand.value)}
                                onCheckedChange={() => handleBigHandToggle(index, hand.value)}
                              />
                              <label htmlFor={`hand-${index}-${hand.value}`} className="text-sm">{hand.label}</label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {!isDraw && events.length > 0 && (
                <Button variant="outline" onClick={addEvent} className="w-full">
                  + 添加得分事件
                </Button>
              )}
            </>
          )}

          {error && <p className="text-red-500 mt-2">{error}</p>}
          
          <Button onClick={handleSubmit} className="w-full mt-4 bg-green-600 hover:bg-green-700" disabled={!isDraw && events.length === 0}>
            提交第 {roundNum} 局结果并结算
          </Button>
        </CardContent>
      </Card>
      
      <RoundResultDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        round={currentRoundResult}
        players={players}
        roundScores={currentRoundScores}
      />
    </>
  );
}
