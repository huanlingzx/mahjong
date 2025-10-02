// lib/scoringEngine.js

// --- 1. 常量和倍率 (Constants and Multipliers) ---

// 默认基础分，现在可配置
export let BASE_SCORE = 10; 

// 默认大牌分数，现在可配置
export let BIG_HAND_SCORES = {
  ALL_PUNGS: 20,
  ALL_IN_HAND: 40,
  SEVEN_PAIRS: 40,
  PURE_SUIT: 60,
};

// 更新基础分数和大牌分数 (用于外部配置)
export const updateScoringConstants = (newBaseScore, newBigHandScores) => {
    if (newBaseScore !== undefined) {
        BASE_SCORE = newBaseScore;
    }
    if (newBigHandScores) {
        BIG_HAND_SCORES = { ...BIG_HAND_SCORES, ...newBigHandScores };
    }
};


// 不同动作的基础倍率 (相对于 BASE_SCORE)
export const ACTION_MULTIPLIERS = {
  RONG_HU: 1,
  ZI_MO: 2,
  CONCEALED_KONG: 2,
  PUNG_KONG: 1, 
  ADDED_KONG: 1,
};

// 动作的中文描述映射 (调整标签)
export const ACTION_LABELS = {
  RONG_HU: '荣和', // 调整为荣和
  ZI_MO: '自摸',
  CONCEALED_KONG: '暗杠',
  PUNG_KONG: '明杠', // 调整为明杠
  ADDED_KONG: '加杠',
  ALL_PUNGS: '碰碰胡',
  ALL_IN_HAND: '全求人',
  SEVEN_PAIRS: '七对',
  PURE_SUIT: '清一色',
};

// --- 2. 辅助函数 ---

/**
 * 计算玩家的初始计分倍率。
 */
export const calculatePlayerMultiplier = (config) => {
  if (!config) return 1;
  const numRedDragons = typeof config.numRedDragons === 'number' ? config.numRedDragons : 0;
  return 1 + (config.isDoubled ? 1 : 0) + numRedDragons;
};

/**
 * 计算一个杠事件潜在的总赢得分数 (用于杠冲计算).
 */
const calculatePotentialKongWinnings = (event, playerConfigs, allPlayerIds) => {
  // ... [此函数逻辑保持不变，因为它只依赖基础分数和倍率]
  const actorConfig = playerConfigs.find(p => p.playerId === event.actorId);
  const M_A = calculatePlayerMultiplier(actorConfig);
  const M_Action = ACTION_MULTIPLIERS[event.type];
  let potentialWinnings = 0;
  
  const isSelfPaidKong = ['CONCEALED_KONG', 'ADDED_KONG'].includes(event.type);

  if (isSelfPaidKong) {
    const payers = allPlayerIds.filter(id => id !== event.actorId);
    payers.forEach(payerId => {
      const payerConfig = playerConfigs.find(p => p.playerId === payerId);
      const M_P = calculatePlayerMultiplier(payerConfig);
      const scorePerPayer = BASE_SCORE * M_Action * M_A * M_P;
      potentialWinnings += scorePerPayer;
    });

  } else if (event.type === 'PUNG_KONG' && event.victimId) {
    const victimConfig = playerConfigs.find(p => p.playerId === event.victimId);
    const M_V = calculatePlayerMultiplier(victimConfig);
    potentialWinnings = BASE_SCORE * M_Action * M_A * M_V;
  }
  
  return potentialWinnings;
};


/**
 * 主函数：计算单局分数。
 */
export const calculateRoundScores = (roundResult, allPlayerIds) => {
  const { playerConfigs, events } = roundResult;
  const scores = allPlayerIds.reduce((acc, id) => ({ ...acc, [id]: 0 }), {});
  
  if (roundResult.isDraw) {
      return scores;
  }

  const playerMultipliers = playerConfigs.reduce((acc, config) => ({
    ...acc,
    [config.playerId]: calculatePlayerMultiplier(config)
  }), {});

  // --- 遍历事件并计算分数 ---
  events.forEach(event => {
    const M_A = playerMultipliers[event.actorId];
    const M_Action = ACTION_MULTIPLIERS[event.type];
    
    // 1. 处理杠冲 (Kong Backfire)
    if (event.isBackfired && event.huVictimId) {
      const kongEvent = event;
      const huActorId = event.huVictimId; 

      const potentialWinnings = calculatePotentialKongWinnings(kongEvent, playerConfigs, allPlayerIds);
      
      // S_Hu (基础分)
      const M_B = playerMultipliers[huActorId]; // 胡牌者倍率
      const M_V = playerMultipliers[kongEvent.actorId]; // 杠者 (受害者) 倍率
      const M_HuAction = ACTION_MULTIPLIERS.RONG_HU;
      const scoreHu = BASE_SCORE * M_HuAction * M_B * M_V;
      
      // 杠者支付总额: P_W + S_Hu
      const totalPay = potentialWinnings + scoreHu;
      
      scores[kongEvent.actorId] -= totalPay; 
      scores[huActorId] += totalPay;         

      // 计算大牌额外奖金 (Flat Rate)
      const bigHandBonus = event.bigHands.reduce((sum, hand) => sum + BIG_HAND_SCORES[hand], 0);
      
      // **杠冲时，大牌奖金由杠者支付给胡牌者**
      scores[kongEvent.actorId] -= bigHandBonus; 
      scores[huActorId] += bigHandBonus;         

      return; 
    }

    // 2. 处理标准分数 (Standard Scores)
    
    if (event.type === 'RONG_HU' || event.type === 'PUNG_KONG') {
      // 荣和 / 明杠
      
      // 2.1 基础分计算 (只由点炮/点杠玩家支付)
      if (event.victimId) {
          const M_V = playerMultipliers[event.victimId];
          const score = BASE_SCORE * M_Action * M_A * M_V; // 基础分参与倍率
          
          scores[event.actorId] += score;
          scores[event.victimId] -= score;
      }
      
      // 2.2 添加大牌奖金 (仅 Rong Hu) - 平分，由所有非胡牌玩家支付
      if (event.type === 'RONG_HU') {
        const bigHandBonus = event.bigHands.reduce((sum, hand) => sum + BIG_HAND_SCORES[hand], 0);
        
        // 支付大牌奖金的玩家：所有非胡牌者 (3人)
        const payers = allPlayerIds.filter(id => id !== event.actorId); 
        
        payers.forEach(payerId => {
            scores[event.actorId] += bigHandBonus;
            scores[payerId] -= bigHandBonus;
        });
      }
      
    } else if (['ZI_MO', 'CONCEALED_KONG', 'ADDED_KONG'].includes(event.type)) {
      // 自摸 / 暗杠 / 加杠: 所有其他 3 玩家 (P) 支付给行动者 (A)
      const payers = allPlayerIds.filter(id => id !== event.actorId);
      
      payers.forEach(payerId => {
        const M_P = playerMultipliers[payerId];
        
        // 基础/杠分 (参与倍率)
        const scorePerPayer = BASE_SCORE * M_Action * M_A * M_P;
        scores[event.actorId] += scorePerPayer;
        scores[payerId] -= scorePerPayer;
        
        // 2.2 添加大牌奖金 (仅 Zi Mo) - 平分，由每个支付者支付 (不参与倍率)
        if (event.type === 'ZI_MO') {
          const bigHandBonus = event.bigHands.reduce((sum, hand) => sum + BIG_HAND_SCORES[hand], 0);
          scores[event.actorId] += bigHandBonus;
          scores[payerId] -= bigHandBonus;
        }
      });
    }
  });

  return scores;
};
