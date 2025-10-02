// components/ScoringConfig.jsx
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BIG_HAND_SCORES, BASE_SCORE, updateScoringConstants, ACTION_LABELS } from '@/lib/scoringEngine';

export default function ScoringConfig({ setIsConfigComplete }) {
  const [baseScore, setBaseScore] = useState(BASE_SCORE);
  const [bigHandScores, setBigHandScores] = useState(BIG_HAND_SCORES);
  
  const handleBigHandChange = (key, value) => {
    // 确保全求人分数是碰碰胡的两倍
    if (key === 'ALL_PUNGS') {
        const newPungs = parseInt(value) || 0;
        setBigHandScores(prev => ({
            ...prev,
            ALL_PUNGS: newPungs,
            ALL_IN_HAND: newPungs * 2 // 强制更新全求人
        }));
    } else {
        setBigHandScores(prev => ({
            ...prev,
            [key]: parseInt(value) || 0
        }));
    }
  };
  
  const handleSave = () => {
    if (baseScore <= 0 || Object.values(bigHandScores).some(score => score < 0)) {
        alert("基础分数和大牌分数必须是正数或零。");
        return;
    }
    
    // 更新全局常量
    updateScoringConstants(baseScore, bigHandScores);
    setIsConfigComplete(true);
  };

  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle>1. 设置计分基础参数</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 基础分数设置 */}
        <div className="flex items-center space-x-4 border-b pb-4">
          <label className="w-32 font-medium">基础分数 (BASE_SCORE):</label>
          <Input
            type="number"
            min="1"
            value={baseScore}
            onChange={(e) => setBaseScore(parseInt(e.target.value) || 1)}
            className="w-24 text-center"
          />
        </div>
        
        {/* 大牌分数设置 */}
        <h4 className="font-semibold">大牌额外分数:</h4>
        <div className="space-y-3">
          {Object.keys(bigHandScores).map(key => (
            <div key={key} className="flex items-center space-x-4">
              <label className="w-32 text-sm">{ACTION_LABELS[key]}:</label>
              <Input
                type="number"
                min="0"
                value={bigHandScores[key]}
                onChange={(e) => handleBigHandChange(key, e.target.value)}
                className="w-24 text-center"
                disabled={key === 'ALL_IN_HAND'} // 全求人分数自动计算
              />
              {/* {key === 'ALL_PUNGS' && (
                  <span className="text-xs text-gray-500"> (全求人 = 碰碰胡 x 2)</span>
              )} */}
            </div>
          ))}
        </div>
        
        <Button onClick={handleSave} className="w-full">
          保存配置，进入玩家设置
        </Button>
      </CardContent>
    </Card>
  );
}
