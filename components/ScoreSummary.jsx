// components/ScoreSummary.jsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { calculateRoundScores, ACTION_LABELS } from '@/lib/scoringEngine';

export default function ScoreSummary({ rounds, players }) {
  const playerIds = players.map(p => p.id);
  
  // 计算累计总分
  const cumulativeScores = playerIds.reduce((acc, id) => ({ ...acc, [id]: 0 }), {});

  rounds.forEach(round => {
    const roundScores = calculateRoundScores(round, playerIds);
    playerIds.forEach(id => {
      cumulativeScores[id] += roundScores[id];
    });
  });

  // 排序玩家以显示排名
  const sortedPlayers = players.slice().sort((a, b) => cumulativeScores[b.id] - cumulativeScores[a.id]);


  return (
    <div className="mt-8 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>累计总分排名</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table className="min-w-[100px] md:min-w-0">
            <TableHeader>
              <TableRow>
                <TableHead>排名</TableHead>
                <TableHead>玩家</TableHead>
                <TableHead className="text-right">总得分</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedPlayers.map((p, index) => (
                <TableRow key={p.id} className={index === 0 ? "bg-yellow-50 font-bold" : ""}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{p.name}</TableCell>
                    <TableCell className={`text-right text-lg ${cumulativeScores[p.id] >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {cumulativeScores[p.id]}
                    </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 历史记录 */}
      <h2 className="text-2xl font-bold pt-4">历史记录 ({rounds.length} 局)</h2>
      {rounds.slice().reverse().map((round, index) => { // 反向显示，最新局在前
        const roundScores = calculateRoundScores(round, playerIds);
        return (
          <Card key={round.roundId}>
            <CardHeader>
              <CardTitle>第 {round.roundId} 局</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table className="min-w-[100px] md:min-w-0">
                <TableHeader>
                  <TableRow>
                    <TableHead>玩家</TableHead>
                    {players.map(p => (
                      <TableHead key={p.id} className="text-right">{p.name}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell>本局得分</TableCell>
                    {players.map(p => (
                      <TableCell key={p.id} className={`text-right ${roundScores[p.id] >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {roundScores[p.id]}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
              <details className="mt-4 p-2 border rounded">
                <summary className="font-medium cursor-pointer">查看详细事件</summary>
                {round.isDraw ? (
                    <p className="mt-2 text-gray-600">本局为流局，无得分事件。</p>
                ) : (
                    <ul className="list-disc ml-6 mt-2 text-sm space-y-1">
                        {round.events.map((e, idx) => {
                            const actorName = players.find(p => p.id === e.actorId)?.name || e.actorId;
                            const victimName = players.find(p => p.id === e.victimId)?.name;
                            const huVictimName = players.find(p => p.id === e.huVictimId)?.name;
                            
                            let description = `${actorName} 进行了 ${ACTION_LABELS[e.type]}`;

                            if (e.isBackfired) {
                                description += ` ⚠️ 发生杠冲! 被 ${huVictimName} 胡牌。`;
                            } else if (e.victimId) {
                                description += ` (受害者: ${victimName})`;
                            }
                            
                            if (e.bigHands && e.bigHands.length > 0) {
                                const bigHandLabels = e.bigHands.map(hand => ACTION_LABELS[hand]).join('、');
                                description += ` [大牌: ${bigHandLabels}]`;
                            }
                            
                            return <li key={idx}>{description}</li>;
                        })}
                    </ul>
                )}
              </details>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
