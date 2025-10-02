// lib/dataAnalysis.js

import { calculateRoundScores, ACTION_LABELS, BIG_HAND_SCORES } from "./scoringEngine";

/**
 * 统计所有历史数据，生成分析报告。
 * @param {Array} rounds - 历史局数数据
 * @param {Array} players - 玩家配置
 * @returns {object} 包含总览、操作统计、分数曲线等数据的对象
 */
export const analyzeData = (rounds, players) => {
    const playerIds = players.map(p => p.id);
    
    // 初始化统计数据
    const initialStats = playerIds.reduce((acc, id) => ({
        ...acc,
        [id]: {
            name: players.find(p => p.id === id).name,
            totalScore: 0,
            scoreHistory: [0], // 用于分数曲线
            
            // 操作统计
            huCount: 0,
            ziMoCount: 0,
            rongHuCount: 0,
            kongCount: 0,
            anGangCount: 0,      // 暗杠
            pungKongCount: 0,   // 明杠/点杠
            addedKongCount: 0,  // 加杠
            kongBackfireCount: 0,
            
            // 输分统计 (点炮/放杠)
            dianPaoCount: 0, // 点炮次数
            dianGangCount: 0, // 点杠次数
            
            // 倍率统计
            totalRedDragons: 0,
            totalDoubledRounds: 0,
            
            // 大牌统计
            bigHandCounts: Object.keys(BIG_HAND_SCORES).reduce((h, key) => ({ ...h, [key]: 0 }), {}),
        }
    }), {});

    // 累积处理每局数据
    let stats = initialStats;
    
    rounds.forEach(round => {
        const roundScores = calculateRoundScores(round, playerIds);

        playerIds.forEach(id => {
            const playerStat = stats[id];
            
            // 累积总分和历史
            playerStat.totalScore += roundScores[id];
            playerStat.scoreHistory.push(playerStat.totalScore);

            // 累积倍率信息
            const config = round.playerConfigs.find(c => c.playerId === id);
            if (config) {
                playerStat.totalRedDragons += (config.numRedDragons || 0);
                if (config.isDoubled) {
                    playerStat.totalDoubledRounds += 1;
                }
            }
        });

        // 处理事件统计
        if (!round.isDraw) {
            round.events.forEach(event => {
                const actorId = event.actorId;
                const isHu = event.type === 'RONG_HU' || event.type === 'ZI_MO';
                
                // A. 胡牌统计
                if (isHu || event.isBackfired) {
                    const huActorId = event.isBackfired ? event.huVictimId : actorId;
                    stats[huActorId].huCount += 1;
                    
                    if (event.type === 'ZI_MO' && !event.isBackfired) {
                        stats[huActorId].ziMoCount += 1;
                    } else if (event.type === 'RONG_HU' || event.isBackfired) {
                        stats[huActorId].rongHuCount += 1;
                    }
                    
                    // 大牌统计
                    event.bigHands.forEach(hand => {
                        stats[huActorId].bigHandCounts[hand] += 1;
                    });
                }
                
                // B. 杠统计 (Actor)
                if (event.type.includes('KONG')) {
                    stats[actorId].kongCount += 1;
                    if (event.type === 'CONCEALED_KONG') {
                         stats[actorId].anGangCount += 1; // 暗杠
                    } else if (event.type === 'PUNG_KONG') {
                         stats[actorId].pungKongCount += 1; // 点杠
                    } else if (event.type === 'ADDED_KONG') {
                         stats[actorId].addedKongCount += 1; // 加杠
                    }
                    
                    if (event.isBackfired) {
                        stats[actorId].kongBackfireCount += 1;
                    }
                }
                
                // C. 输分统计 (Victim)
                if (event.victimId) {
                    if (event.type === 'RONG_HU') {
                        stats[event.victimId].dianPaoCount += 1;
                    } else if (event.type === 'PUNG_KONG') {
                        stats[event.victimId].dianGangCount += 1;
                    }
                }
                
            });
        }
    });
    
    // 转换成数组方便渲染
    const playerStatsArray = Object.values(stats);

    return {
        totalRounds: rounds.length,
        playerStatsArray,
    };
};
