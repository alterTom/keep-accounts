import { describe, expect, it } from 'vitest';
import { advanceSnakeGame, changeDirection, createInitialSnakeGame, type SnakeGameState } from './snakeGameModel';

const baseState = (overrides: Partial<SnakeGameState> = {}): SnakeGameState => ({
  boardSize: 6,
  direction: 'right',
  nextDirection: 'right',
  snake: [
    { x: 2, y: 2 },
    { x: 1, y: 2 },
    { x: 0, y: 2 },
  ],
  food: { x: 4, y: 2 },
  score: 0,
  status: 'playing',
  ...overrides,
});

describe('snakeGameModel', () => {
  it('creates an initial centered snake with food on an empty cell', () => {
    const state = createInitialSnakeGame(12);

    expect(state.boardSize).toBe(12);
    expect(state.status).toBe('ready');
    expect(state.score).toBe(0);
    expect(state.direction).toBe('right');
    expect(state.snake).toEqual([
      { x: 6, y: 6 },
      { x: 5, y: 6 },
      { x: 4, y: 6 },
    ]);
    expect(state.snake).not.toContainEqual(state.food);
  });

  it('ignores immediate reverse direction changes', () => {
    const state = baseState();

    expect(changeDirection(state, 'left').nextDirection).toBe('right');
    expect(changeDirection(state, 'up').nextDirection).toBe('up');
  });

  it('prevents rapid queued turns from reversing the pending direction', () => {
    const state = baseState();

    const turnedUp = changeDirection(state, 'up');
    const attemptedReverse = changeDirection(turnedUp, 'down');
    const next = advanceSnakeGame(attemptedReverse);

    expect(attemptedReverse.nextDirection).toBe('up');
    expect(next.status).toBe('playing');
    expect(next.snake[0]).toEqual({ x: 2, y: 1 });
  });

  it('moves one cell and preserves length when no food is eaten', () => {
    const next = advanceSnakeGame(baseState({ food: { x: 5, y: 5 } }));

    expect(next.snake).toEqual([
      { x: 3, y: 2 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ]);
    expect(next.score).toBe(0);
    expect(next.status).toBe('playing');
  });

  it('grows, scores, and places next food after eating', () => {
    const next = advanceSnakeGame(baseState({ food: { x: 3, y: 2 } }));

    expect(next.snake).toEqual([
      { x: 3, y: 2 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ]);
    expect(next.score).toBe(1);
    expect(next.food).not.toEqual({ x: 3, y: 2 });
    expect(next.snake).not.toContainEqual(next.food);
  });

  it('ends the game after eating the final empty cell', () => {
    const next = advanceSnakeGame(baseState({
      boardSize: 2,
      snake: [
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 },
      ],
      food: { x: 1, y: 0 },
    }));

    expect(next.score).toBe(1);
    expect(next.snake).toHaveLength(4);
    expect(next.status).toBe('gameOver');
    expect(next.food).toEqual({ x: 1, y: 0 });
  });

  it('ends the game when the snake hits a wall', () => {
    const next = advanceSnakeGame(baseState({ snake: [{ x: 5, y: 2 }], food: { x: 0, y: 0 } }));

    expect(next.status).toBe('gameOver');
    expect(next.snake).toEqual([{ x: 5, y: 2 }]);
  });

  it('ends the game when the snake hits itself', () => {
    const next = advanceSnakeGame(baseState({
      direction: 'up',
      nextDirection: 'left',
      snake: [
        { x: 2, y: 2 },
        { x: 1, y: 2 },
        { x: 1, y: 3 },
        { x: 2, y: 3 },
      ],
      food: { x: 5, y: 5 },
    }));

    expect(next.status).toBe('gameOver');
    expect(next.snake[0]).toEqual({ x: 2, y: 2 });
  });
});

