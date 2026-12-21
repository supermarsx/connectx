import { describe, expect, it, vi } from 'vitest';
vi.mock('../db/redis.js', () => ({ redis: { set: vi.fn().mockResolvedValue('OK') } }));
vi.mock('../db/provider.js', () => ({ getDb: vi.fn() }));
import { MatchManager } from '../game/matchManager.js';

describe('authoritative round progression', () => {
  it('accepts one transition per win, rotates the starter, and preserves every blackout', async () => {
    vi.useFakeTimers();
    try {
      const manager = new MatchManager();
      const m = manager.createMatch(['a', 'b'].map(userId => ({ userId, name:userId, color:userId, isBot:false })),
        { mode:'fullboard', rows:6, cols:7, connectN:4, totalRounds:4 }, 'round-test');
      const move = (col: number) => manager.processMove(m.matchId, m.players[m.currentTurnIndex].userId, col, true);
      expect(manager.startNextRound(m.matchId)).toBeNull();
      for (const [round, left] of [[1,0],[2,2]]) {
        for (const c of [left,left+1,left,left+1,left,left+1]) expect((await move(c)).type).toBe('moved');
        expect((await move(left)).type).toBe('roundEnd');
        expect((await move(6)).type).toBe('invalid');
        expect(manager.startNextRound(m.matchId)?.round).toBe(round+1);
        expect(m.currentTurnIndex).toBe(round % 2);
        expect(manager.startNextRound(m.matchId)).toBeNull();
      }
      expect(m.blockedCells.flat().filter(Boolean)).toHaveLength(14);
      expect(await move(0)).toMatchObject({ type:'moved', col:0, row:1 });
    } finally { vi.clearAllTimers(); vi.useRealTimers(); }
  });
});
