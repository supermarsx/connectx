import { getBotMove } from './bot.ts';
import type { Board, BoardConfig, PlayerId } from './types.ts';

export interface BotJob {
  board: Board;
  player: PlayerId;
  config: BoardConfig;
  blocked?: boolean[][];
  players: number;
}

self.onmessage = ({ data }: MessageEvent<BotJob>) => {
  self.postMessage(getBotMove(data.board, data.player, 'hard', data.config, data.blocked, data.players));
};
