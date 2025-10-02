// components/AnalyticsPage.jsx
import { useMemo } from 'react';
import { analyzeData } from '@/lib/dataAnalysis';
import { exportJson } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACTION_LABELS, BIG_HAND_SCORES } from '@/lib/scoringEngine';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export default function AnalyticsPage({ rounds, players, onBack }) {
  const analysis = useMemo(() => analyzeData(rounds, players), [rounds, players]);
  
  // 导出统计报告
  const handleExportStats = () => {
    exportJson(analysis, 'mahjong_analysis_report');
  };
  
  // 导出原始回合数据
  const handleExportRounds = () => {
    exportJson({ rounds, players }, 'mahjong_raw_data');
  };

  // 准备分数曲线数据
  const scoreChartData = useMemo(() => {
    if (!analysis.playerStatsArray || analysis.playerStatsArray.length === 0) return [];

    const maxLength = analysis.playerStatsArray[0].scoreHistory.length;
    const data = [];

    for (let i = 0; i < maxLength; i++) {
        const roundData = { name: `第 ${i} 局` };
        analysis.playerStatsArray.forEach(stats => {
            roundData[stats.name] = stats.scoreHistory[i];
        });
        data.push(roundData);
    }
    return data;
  }, [analysis]);

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300']; // 4种颜色对应4个玩家

  if (analysis.totalRounds === 0) {
    return (
      <div className="text-center p-10">
        <h2 className="text-2xl font-bold mb-4">数据分析</h2>
        <p>暂无已结算的局数数据可供分析。</p>
        <Button onClick={onBack} className="mt-4">返回计分</Button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-8">
      <div className="flex justify-between items-center border-b pb-4">
      <h2 className="text-3xl font-bold">数据分析报告 ({analysis.totalRounds} 局)</h2>
        
        <div className="flex space-x-3">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                        导出数据
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuLabel>选择导出内容</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleExportStats}>
                        导出统计报告 (JSON)
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleExportRounds}>
                        导出原始回合数据 (JSON)
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
            
            <Button onClick={onBack}>返回计分</Button>
        </div>
      </div>

      {/* 1. 分数曲线图 */}
      <Card>
        <CardHeader><CardTitle>累计分数曲线</CardTitle></CardHeader>
        <CardContent style={{ width: '100%', height: 400 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={scoreChartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => [`${value} 分`, '累计得分']} />
              <Legend />
              {analysis.playerStatsArray.map((stats, index) => (
                <Line 
                  key={stats.name}
                  type="monotone" 
                  dataKey={stats.name} 
                  stroke={COLORS[index % COLORS.length]} 
                  activeDot={{ r: 8 }} 
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* 2. 玩家操作统计 */}
      <Card>
        <CardHeader><CardTitle>玩家操作统计</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table className="min-w-[1000px]">
            <TableHeader>
              <TableRow className="text-xs">
                <TableHead>玩家</TableHead>
                <TableHead>总得分</TableHead>
                <TableHead>胡牌次数</TableHead>
                <TableHead>自摸</TableHead>
                <TableHead>荣和</TableHead>
                <TableHead>点炮次数 (输)</TableHead>
                <TableHead>暗杠</TableHead>
                <TableHead>加杠</TableHead>
                <TableHead>明杠</TableHead>
                <TableHead>点杠次数 (输)</TableHead>
                <TableHead>杠冲次数</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.playerStatsArray.map(stats => (
                <TableRow key={stats.name} className="text-xs">
                  <TableCell className="font-medium">{stats.name}</TableCell>
                  <TableCell className={`font-bold ${stats.totalScore >= 0 ? 'text-green-600' : 'text-red-600'}`}>{stats.totalScore}</TableCell>
                  <TableCell>{stats.huCount}</TableCell>
                  <TableCell>{stats.ziMoCount}</TableCell>
                  <TableCell>{stats.rongHuCount}</TableCell>
                  <TableCell className="text-red-500">{stats.dianPaoCount}</TableCell>
                  <TableCell>{stats.anGangCount}</TableCell>
                  <TableCell>{stats.addedKongCount}</TableCell>
                  <TableCell>{stats.pungKongCount}</TableCell>
                  <TableCell className="text-red-500">{stats.dianGangCount}</TableCell>
                  <TableCell className="text-red-700">{stats.kongBackfireCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 3. 大牌统计 */}
      <Card>
        <CardHeader><CardTitle>大牌次数统计</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table className="min-w-[600px]">
            <TableHeader>
              <TableRow>
                <TableHead>玩家</TableHead>
                {Object.keys(BIG_HAND_SCORES).map(key => (
                  <TableHead key={key}>{ACTION_LABELS[key]}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.playerStatsArray.map(stats => (
                <TableRow key={stats.name}>
                  <TableCell className="font-medium">{stats.name}</TableCell>
                  {Object.keys(BIG_HAND_SCORES).map(key => (
                    <TableCell key={key}>{stats.bigHandCounts[key]}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* 4. 倍率信息统计 */}
      <Card>
        <CardHeader><CardTitle>倍率相关统计</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table className="min-w-[500px]">
            <TableHeader>
              <TableRow>
                <TableHead>玩家</TableHead>
                <TableHead>总红中数</TableHead>
                <TableHead>开局加倍局数</TableHead>
                <TableHead>平均红中数</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analysis.playerStatsArray.map(stats => (
                <TableRow key={stats.name}>
                  <TableCell className="font-medium">{stats.name}</TableCell>
                  <TableCell>{stats.totalRedDragons}</TableCell>
                  <TableCell>{stats.totalDoubledRounds}</TableCell>
                  <TableCell>{(stats.totalRedDragons / analysis.totalRounds).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
