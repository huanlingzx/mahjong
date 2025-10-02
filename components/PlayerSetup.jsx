// components/PlayerSetup.jsx
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PlayerSetup({ players, setPlayers, setIsSetupComplete }) {
  const handleNameChange = (id, newName) => {
    setPlayers(players.map(p => 
      p.id === id ? { ...p, name: newName } : p
    ));
  };
  
  const handlePermanentDoubleChange = (id, checked) => {
    setPlayers(players.map(p => 
      p.id === id ? { ...p, isPermanentDouble: checked } : p
    ));
  };
  
  const handleSave = () => {
    if (players.every(p => p.name && p.name.trim() !== '')) {
      setIsSetupComplete(true);
    } else {
      alert("请确保所有 4 位玩家都输入了姓名。");
    }
  };

  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle>2. 设置玩家姓名</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {players.map(player => (
          <div key={player.id} className="flex flex-col space-y-2 p-2 border rounded">
            <div className="flex items-center space-x-2">
                <label className="w-20 font-medium">{player.id.toUpperCase()}:</label>
                <Input
                value={player.name}
                onChange={(e) => handleNameChange(player.id, e.target.value)}
                placeholder={`玩家 ${player.id.slice(1)} 姓名`}
                />
            </div>
            <div className="flex items-center space-x-2 pt-1 border-t">
                <Checkbox
                    id={`perm-double-${player.id}`}
                    checked={!!player.isPermanentDouble}
                    onCheckedChange={(checked) => handlePermanentDoubleChange(player.id, checked)}
                />
                <label htmlFor={`perm-double-${player.id}`} className="text-sm">
                    默认开局加倍
                </label>
            </div>
          </div>
        ))}
        <Button onClick={handleSave} className="w-full">
          完成设置，开始计分
        </Button>
      </CardContent>
    </Card>
  );
}
