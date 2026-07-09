import { Button, Space, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import {
  advanceSnakeGame,
  changeDirection,
  createInitialSnakeGame,
  type SnakeDirection,
  type SnakeGameStatus,
} from './snakeGameModel';

const { Text } = Typography;

const boardSize = 16;
const tickMs = 140;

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

    const timer = window.setInterval(() => {
      setGame((current) => advanceSnakeGame(current));
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [game.status]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }

      const direction = keyDirection[event.key];
      if (!direction) {
        return;
      }

      event.preventDefault();
      setGame((current) => {
        const nextGame = current.status === 'ready' ? { ...current, status: 'playing' as const } : current;
        return changeDirection(nextGame, direction);
      });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const cells = useMemo(() => {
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

