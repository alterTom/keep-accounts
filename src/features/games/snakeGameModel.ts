export type SnakeDirection = 'up' | 'down' | 'left' | 'right';
export type SnakeGameStatus = 'ready' | 'playing' | 'paused' | 'gameOver';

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
  const snake = [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center },
  ];

  return {
    boardSize,
    direction: 'right',
    nextDirection: 'right',
    snake,
    food: placeFood(boardSize, snake),
    score: 0,
    status: 'ready',
  };
};

export const changeDirection = (state: SnakeGameState, direction: SnakeDirection): SnakeGameState => {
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
    return state;
  }

  const offset = directionOffset[state.nextDirection];
  const head = state.snake[0];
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
  const nextBody = hasEatenFood ? state.snake : state.snake.slice(0, -1);

  if (isOccupied(nextHead, nextBody)) {
    return {
      ...state,
      status: 'gameOver',
    };
  }

  const nextSnake = [nextHead, ...nextBody];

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

