export type SnakeDirection = 'up' | 'down' | 'left' | 'right';
export type SnakeGameStatus = 'ready' | 'playing' | 'paused' | 'gameOver';

/**
 * 贪吃蛇纯状态模型不依赖 React 或 DOM，方便用单元测试覆盖移动、碰撞、吃食物和结束条件。
 * 状态推进采用不可变返回值，UI 层只需要 setState，不需要在组件里维护复杂副作用。
 * 食物放置使用确定性扫描而不是随机数，优先保证测试稳定和边界场景可复现。
 */

export type SnakePoint = {
  x: number;
  y: number;
};

export type SnakeGameState = {
  boardSize: number;
  direction: SnakeDirection;
  nextDirection: SnakeDirection;
  snake: SnakePoint[];
  food: SnakePoint;
  score: number;
  status: SnakeGameStatus;
};

const directionOffset: Record<SnakeDirection, SnakePoint> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

// 反向映射用于阻止蛇头立即 180 度掉头，否则下一帧会直接撞到自己的身体。
const oppositeDirection: Record<SnakeDirection, SnakeDirection> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const pointsEqual = (first: SnakePoint, second: SnakePoint) => first.x === second.x && first.y === second.y;

const isOccupied = (point: SnakePoint, occupied: SnakePoint[]) => occupied.some((item) => pointsEqual(item, point));

export const createInitialSnakeGame = (boardSize = 16): SnakeGameState => {
  const center = Math.floor(boardSize / 2);
  // 初始蛇放在棋盘中心并向右移动，身体向左展开，确保第一步不会越界或自撞。
  const snake = [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center },
  ];
  const food = placeFood(boardSize, snake);
  if (!food) {
    throw new Error('棋盘空间不足，无法放置食物');
  }

  return {
    boardSize,
    direction: 'right',
    nextDirection: 'right',
    snake,
    food,
    score: 0,
    status: 'ready',
  };
};

export const changeDirection = (state: SnakeGameState, direction: SnakeDirection): SnakeGameState => {
  // 使用 nextDirection 而不是 direction 判断反向，防止一帧内快速按键排队后绕过反向限制。
  if (oppositeDirection[state.nextDirection] === direction) {
    return state;
  }

  return {
    ...state,
    nextDirection: direction,
  };
};

export const advanceSnakeGame = (state: SnakeGameState): SnakeGameState => {
  if (state.status !== 'playing') {
    // 非 playing 状态不推进棋盘，暂停、准备和结束状态都保持当前画面稳定。
    return state;
  }

  const offset = directionOffset[state.nextDirection];
  const head = state.snake[0];
  // 下一帧先计算新蛇头，再统一判断越界、吃食物和自撞，保证状态转换顺序可预测。
  const nextHead = {
    x: head.x + offset.x,
    y: head.y + offset.y,
  };

  if (nextHead.x < 0 || nextHead.y < 0 || nextHead.x >= state.boardSize || nextHead.y >= state.boardSize) {
    return {
      ...state,
      status: 'gameOver',
    };
  }

  const hasEatenFood = pointsEqual(nextHead, state.food);
  // 没吃到食物时去掉尾巴，允许蛇头移动到上一帧尾巴所在格；吃到食物时保留全身实现增长。
  const nextBody = hasEatenFood ? state.snake : state.snake.slice(0, -1);

  if (isOccupied(nextHead, nextBody)) {
    return {
      ...state,
      status: 'gameOver',
    };
  }

  const nextSnake = [nextHead, ...nextBody];

  // 食物放置在新蛇身之外；棋盘被填满时返回 null，并在本帧后结束游戏。
  const nextFood = hasEatenFood ? placeFood(state.boardSize, nextSnake) : state.food;

  return {
    ...state,
    direction: state.nextDirection,
    snake: nextSnake,
    food: nextFood ?? state.food,
    score: hasEatenFood ? state.score + 1 : state.score,
    status: hasEatenFood && !nextFood ? 'gameOver' : state.status,
  };
};

export const placeFood = (boardSize: number, occupied: SnakePoint[]): SnakePoint | null => {
  // 使用确定性扫描而不是随机数，保证单元测试稳定，也避免极端接近满格时随机重试过久。
  for (let y = 0; y < boardSize; y += 1) {
    for (let x = 0; x < boardSize; x += 1) {
      const point = { x, y };
      if (!isOccupied(point, occupied)) {
        return point;
      }
    }
  }

  return null;
};

