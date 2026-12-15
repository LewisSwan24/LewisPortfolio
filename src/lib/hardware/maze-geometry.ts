/**
 * The maze as it was built, in centimetres. Both the 2D drawing and the 3D
 * model read this file, so they cannot drift apart.
 *
 * Walls come from the team's cutting file and match the exhibition photo and
 * the wall table in the MazeRunners repository. A1 is the top-left cell, as in
 * the console.
 */
export const MAZE = {
  cell: 5,
  cells: 12,
  /** Side of the maze plate, of the clear frame around it, and of the box. */
  plate: 60,
  frame: 66,
  box: 74,
  wallHeight: 5,
  wallThickness: 0.3,
  rimHeight: 5,
  boxHeight: 24,
  /** Plate above the floor of the box. */
  plateHeight: 20,
  holeRadius: 2.35,
  ballRadius: 1.25,
  maxTiltDeg: 30,
} as const;

/** x1, y1, x2, y2 in cells, straight runs joined. */
export const MAZE_WALLS: ReadonlyArray<readonly [number, number, number, number]> = [
  [2, 1, 3, 1], [3, 2, 4, 2], [7, 2, 8, 2], [9, 2, 10, 2], [11, 2, 12, 2], [2, 3, 3, 3],
  [7, 3, 9, 3], [10, 3, 11, 3], [1, 4, 6, 4], [7, 4, 8, 4], [1, 5, 5, 5], [6, 5, 8, 5],
  [11, 5, 12, 5], [0, 6, 1, 6], [2, 6, 4, 6], [8, 6, 10, 6], [3, 7, 9, 7], [10, 7, 11, 7],
  [3, 8, 5, 8], [6, 8, 8, 8], [9, 8, 11, 8], [1, 9, 2, 9], [4, 9, 6, 9], [8, 9, 9, 9],
  [11, 9, 12, 9], [1, 10, 2, 10], [5, 10, 6, 10], [6, 11, 8, 11], [1, 0, 1, 1], [1, 2, 1, 3],
  [1, 7, 1, 9], [2, 1, 2, 2], [2, 3, 2, 4], [2, 7, 2, 9], [2, 11, 2, 12], [3, 2, 3, 3],
  [4, 1, 4, 3], [4, 5, 4, 6], [4, 9, 4, 11], [5, 1, 5, 3], [5, 6, 5, 7], [5, 10, 5, 12],
  [6, 1, 6, 4], [6, 5, 6, 6], [7, 6, 7, 7], [7, 10, 7, 11], [8, 1, 8, 2], [8, 5, 8, 6],
  [8, 8, 8, 9], [9, 2, 9, 3], [9, 5, 9, 6], [9, 7, 9, 8], [9, 10, 9, 11], [10, 4, 10, 5],
  [10, 6, 10, 7], [10, 9, 10, 11], [11, 2, 11, 4], [11, 6, 11, 7], [11, 8, 11, 9], [11, 10, 11, 11],
];

type Cell = `${"A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L"}${number}`;

/** The middle of a cell, in cells from the top-left corner. */
export function cellCentre(ref: Cell): readonly [number, number] {
  return [ref.charCodeAt(0) - 64.5, Number(ref.slice(1)) - 0.5];
}

/** Where the drawing and the model rest the ball. */
export const MAZE_BALL: Cell = "G6";
export const MAZE_START: Cell = "A1";
export const MAZE_FINISH: Cell = "L12";
/** Stars on the plate, each with an infrared sensor underneath. */
export const MAZE_TRAPS: readonly Cell[] = ["C8", "F1", "F11", "I4", "I8", "L6"];
/** Holes that send the ball to the exit at K2. */
export const MAZE_TELEPORTS: readonly Cell[] = ["D5", "C11", "H10"];
export const MAZE_TELEPORT_EXIT: Cell = "K2";
