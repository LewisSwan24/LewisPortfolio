import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HardwareDrawing } from "@/components/three/HardwareDrawing";
import { MAZE, MAZE_TELEPORTS, MAZE_TELEPORT_EXIT, MAZE_TRAPS, MAZE_WALLS, cellCentre } from "@/lib/hardware/maze-geometry";
import { STICK_C_PLUS, STICK_S3 } from "@/lib/hardware/stick-geometry";
import { HARDWARE_TWIN_ZONES } from "@/lib/replay/hardware-twin-map";

describe("hardware measurements", () => {
  it("keeps all 91 wall pieces of the cut maze, inside the plate", () => {
    const pieces = MAZE_WALLS.reduce((n, [x1, y1, x2, y2]) => n + Math.abs(x2 - x1) + Math.abs(y2 - y1), 0);
    expect(pieces).toBe(91);
    for (const [x1, y1, x2, y2] of MAZE_WALLS) {
      expect(x1 === x2 || y1 === y2).toBe(true);
      for (const v of [x1, y1, x2, y2]) expect(v >= 0 && v <= MAZE.cells).toBe(true);
    }
    expect(MAZE.cell * MAZE.cells).toBe(MAZE.plate);
  });

  it("lets the ball travel from A1 to L12", () => {
    const blocked = new Set<string>();
    for (const [x1, y1, x2, y2] of MAZE_WALLS) {
      for (let x = x1; x < x2; x++) blocked.add(`${x},${y1 - 1}|${x},${y1}`);
      for (let y = y1; y < y2; y++) blocked.add(`${x1 - 1},${y}|${x1},${y}`);
    }
    const seen = new Set(["0,0"]);
    const queue = [[0, 0]];
    while (queue.length) {
      const [x, y] = queue.shift() as [number, number];
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (nx < 0 || ny < 0 || nx > 11 || ny > 11 || seen.has(`${nx},${ny}`)) continue;
        const [a, b] = nx + ny > x + y ? [`${x},${y}`, `${nx},${ny}`] : [`${nx},${ny}`, `${x},${y}`];
        if (blocked.has(`${a}|${b}`)) continue;
        seen.add(`${nx},${ny}`);
        queue.push([nx, ny]);
      }
    }
    expect(seen.has("11,11")).toBe(true);
  });

  it("puts each star and hole in a cell of its own", () => {
    const refs = [...MAZE_TRAPS, ...MAZE_TELEPORTS, MAZE_TELEPORT_EXIT];
    expect(new Set(refs.map((r) => cellCentre(r).join())).size).toBe(10);
    expect(cellCentre("A1")).toEqual([0.5, 0.5]);
    expect(cellCentre("L12")).toEqual([11.5, 11.5]);
  });

  it("keeps every part on the body of each device", () => {
    for (const { body, screen, faceKey, sideKey } of [STICK_S3, STICK_C_PLUS]) {
      for (const p of [screen, faceKey]) {
        expect(p.x - p.w / 2).toBeGreaterThan(0);
        expect(p.x + p.w / 2).toBeLessThan(body.w);
        expect(p.y + p.h / 2).toBeLessThan(body.h);
      }
      expect(screen.y + screen.h / 2).toBeLessThan(faceKey.y - faceKey.h / 2);
      expect(sideKey.y + sideKey.h / 2).toBeLessThan(body.h);
    }
  });
});

describe("hardware drawing", () => {
  it("has one part for every zone and lights only the active one", () => {
    for (const slug of ["walkie", "maze", "onthebeat"] as const) {
      for (const zone of HARDWARE_TWIN_ZONES[slug]) {
        const html = renderToStaticMarkup(createElement(HardwareDrawing, { slug, activeZoneId: zone.id, faultState: "nominal", locale: "en" }));
        const lit = [...html.matchAll(/data-zone="([\w-]+)" data-active="true"/g)].map((m) => m[1]);
        expect(lit).toEqual([zone.id]);
        expect(html).not.toMatch(/[一-鿿]/);
      }
    }
  });
});
