import { Button, Space, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import {
  advanceSnakeGame,
  changeDirection,
  createInitialSnakeGame,
  type SnakeDirection,
  type SnakeGameStatus,
} from './snakeGameModel';

/**
 * SnakeGame 是小游戏的渲染和键盘交互层。
 * 真正的移动、碰撞和计分规则都放在 snakeGameModel，组件只负责定时推进和绘制棋盘。
 * 键盘监听会避开输入框，避免用户在记账表单输入时被小游戏抢走方向键或 WASD。
 */

const { Text } = Typography;

const boardSize = 16;
const tickMs = 140;

// 同时支持方向键和 WASD，便于桌面用户用键盘快速操作。
const keyDirection: Record<string, SnakeDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
};

const statusText: Record<SnakeGameStatus, string> = {
  ready: '按开始或方向键开局',
  playing: '游戏进行中',
  paused: '已暂停',
  gameOver: '游戏结束，点击重新开始',
};

export function SnakeGame() {
  const [game, setGame] = useState(() => createInitialSnakeGame(boardSize));

  useEffect(() => {
    if (game.status !== 'playing') {
      return undefined;
    }

    // 只有 playing 状态启动定时器，暂停和结束时清理 interval，避免后台持续推进状态。
    const timer = window.setInterval(() => {
      setGame((current) => advanceSnakeGame(current));
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [game.status]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        // 用户在表单输入时不抢占方向键和 WASD，避免影响记账录入体验。
        return;
      }

      const direction = keyDirection[event.key];
      if (!direction) {
        return;
      }

      event.preventDefault();
      setGame((current) => {
        // 准备状态下按方向键即可开始游戏，减少必须点击“开始”的交互成本。
        const nextGame = current.status === 'ready' ? { ...current, status: 'playing' as const } : current;
        return changeDirection(nextGame, direction);
      });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const cells = useMemo(() => {
    // 棋盘格坐标由 boardSize 派生，缓存后避免每次分数变化都重新构造固定坐标数组。
    return Array.from({ length: game.boardSize * game.boardSize }, (_, index) => ({
      x: index % game.boardSize,
      y: Math.floor(index / game.boardSize),
    }));
  }, [game.boardSize]);

  const startGame = () => {
    setGame((current) => ({
      ...current,
      status: 'playing',
    }));
  };

  const pauseGame = () => {
    setGame((current) => {
      // 同一个按钮在 playing/paused 之间切换，其他状态保持不变，避免结束后被误恢复。
      if (current.status === 'playing') {
        return { ...current, status: 'paused' };
      }

      if (current.status === 'paused') {
        return { ...current, status: 'playing' };
      }

      return current;
    });
  };

  const restartGame = () => {
    setGame({
      ...createInitialSnakeGame(boardSize),
      status: 'playing',
    });
  };

  const isSnakeCell = (x: number, y: number) => game.snake.some((point) => point.x === x && point.y === y);
  // 食物和蛇身按坐标判断 class，渲染层不关心状态机内部的移动细节。
  const isFoodCell = (x: number, y: number) => game.food.x === x && game.food.y === y;

  return (
    <div className="snake-game" aria-label="贪吃蛇游戏区域">
      <div className="snake-game__summary">
        <Space direction="vertical" size={2}>
          <Text strong aria-live="polite">分数：{game.score}</Text>
          <Text className="app-subtitle">{statusText[game.status]}，支持方向键或 WASD。</Text>
        </Space>
        <Space>
          {game.status === 'ready' && <Button type="primary" onClick={startGame}>开始</Button>}
          {(game.status === 'playing' || game.status === 'paused') && (
            <Button onClick={pauseGame}>{game.status === 'paused' ? '继续' : '暂停'}</Button>
          )}
          <Button onClick={restartGame}>{game.status === 'gameOver' ? '重新开始' : '重置'}</Button>
        </Space>
      </div>
      <div className="snake-board" style={{ gridTemplateColumns: `repeat(${game.boardSize}, 1fr)` }}>
        {cells.map((cell) => {
          const classNames = [
            'snake-cell',
            isSnakeCell(cell.x, cell.y) ? 'snake-cell--snake' : '',
            isFoodCell(cell.x, cell.y) ? 'snake-cell--food' : '',
          ].filter(Boolean).join(' ');

          return <div className={classNames} key={`${cell.x}-${cell.y}`} />;
        })}
      </div>
    </div>
  );
}

