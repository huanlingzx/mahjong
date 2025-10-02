// components/RoundResultDialog.jsx
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACTION_LABELS } from '@/lib/scoringEngine';

export default function RoundResultDialog({ isOpen, onClose, round, players, roundScores }) {
  if (!round || !roundScores) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] w-[95%]">
        <DialogHeader>
          <DialogTitle>第 {round.roundId} 局结算结果</DialogTitle>
        </DialogHeader>
        
        {/* 1. 分数表格 */}
        <div className="mt-4 overflow-x-auto">
          <h4 className="font-semibold mb-2">本局得分</h4>
          <Table className="min-w-[600px] md:min-w-0">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">玩家</TableHead>
                <TableHead>红中数</TableHead>
                <TableHead>开局加倍</TableHead>
                <TableHead>初始倍率</TableHead>
                <TableHead className="text-right">净得分</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {players.map(p => {
                const config = round.playerConfigs.find(c => c.playerId === p.id);
                // 确保配置存在
                const numRedDragons = config?.numRedDragons || 0;
                const isDoubled = config?.isDoubled || false;
                const multiplier = config ? (1 + (isDoubled ? 1 : 0) + numRedDragons) : 1;
                
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell>{numRedDragons}</TableCell>
                    <TableCell>{isDoubled ? '是' : '否'}</TableCell>
                    <TableCell>{multiplier}</TableCell>
                    <TableCell className={`text-right font-bold ${roundScores[p.id] >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {roundScores[p.id]}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* 2. 事件详情 */}
        <div className="mt-6">
          <h4 className="font-semibold mb-2">事件详情</h4>
          {round.isDraw ? (
              <p className="text-gray-600">本局为流局，分数无变化。</p>
          ) : (
            <ul className="list-disc ml-6 space-y-2 text-sm">
              {round.events.map((e, idx) => {
                const actorName = players.find(p => p.id === e.actorId)?.name || e.actorId;
                const victimName = players.find(p => p.id === e.victimId)?.name;
                const huVictimName = players.find(p => p.id === e.huVictimId)?.name;

                let description = `${actorName} 进行了 ${ACTION_LABELS[e.type]}`;

                if (e.isBackfired) {
                    // 杠冲描述：强调杠者和胡牌者，如果有点杠受害者，也记录
                    description = `${actorName} 进行了 ${ACTION_LABELS[e.type]}`;
                    if (e.type === 'PUNG_KONG' && victimName) {
                        description += ` (放杠者: ${victimName})`;
                    }
                    description += ` ⚠️ 发生杠冲！被 ${huVictimName} 胡牌。`;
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
