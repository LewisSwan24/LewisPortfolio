import { Box3, Vector3, type Mesh } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildHardwareModel, modelCorners, type HardwarePalette } from "@/components/three/hardware-model";
import { MAZE } from "@/lib/hardware/maze-geometry";
import { STICK_C_PLUS, STICK_S3 } from "@/lib/hardware/stick-geometry";
import { HARDWARE_TWIN_ZONES } from "@/lib/replay/hardware-twin-map";

const palette: HardwarePalette = {
  bg: "#f5f5f7",
  surface: "#ffffff",
  text: "#2c2c2e",
  line: "#2c2c2e",
  hot: "#0066cc",
  danger: "#b3261e",
};

const build = (slug: "walkie" | "maze" | "onthebeat") => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  return buildHardwareModel(slug, palette, "en");
};

/** Size of one solid, without its drawn edges. */
const sizeOf = (mesh: Mesh) => {
  mesh.geometry.computeBoundingBox();
  return (mesh.geometry.boundingBox as Box3).getSize(new Vector3());
};

afterEach(() => vi.restoreAllMocks());

describe("hardware 3D model", () => {
  it("has a part and a view for every zone", () => {
    for (const slug of ["walkie", "maze", "onthebeat"] as const) {
      const model = build(slug);
      expect([...model.zones.keys()].sort()).toEqual(HARDWARE_TWIN_ZONES[slug].map((z) => z.id).sort());
      for (const { id } of HARDWARE_TWIN_ZONES[slug]) {
        expect(model.zones.get(id)?.children.length).toBeGreaterThan(0);
        expect(Number.isFinite(model.view(id).yaw + model.view(id).pitch)).toBe(true);
      }
      expect(modelCorners(model.root).every((p) => Number.isFinite(p.length()))).toBe(true);
      model.dispose();
    }
  });

  it("builds both devices at the measured size", () => {
    const shells = (slug: "walkie" | "onthebeat") => {
      const found: Mesh[] = [];
      build(slug).root.traverse((node) => node.name === "shell" && found.push(node as Mesh));
      return found.map((m) => sizeOf(m).toArray().map((n) => Number(n.toFixed(2))));
    };
    const size = ({ body }: typeof STICK_S3) => [body.w, body.h, body.d];
    expect(shells("walkie")).toEqual([size(STICK_S3)]);
    expect(shells("onthebeat")).toEqual([size(STICK_C_PLUS), size(STICK_S3)]);
  });

  it("keeps the walls on the 60 cm plate and 5 cm high", () => {
    const walls = build("maze").root.getObjectByName("walls") as Mesh;
    const size = sizeOf(walls);
    expect(size.x).toBeLessThanOrEqual(MAZE.plate + MAZE.wallThickness);
    expect(size.z).toBeLessThanOrEqual(MAZE.plate + MAZE.wallThickness);
    expect(size.y).toBeCloseTo(MAZE.wallHeight);
  });

  it("tips the frame for one pair of straps and the plate for the other, then comes to rest", () => {
    const model = build("maze");
    const settle = (zone: "wristband-a" | "wristband-b" | "tray") => {
      model.apply({ activeZoneId: zone, faultState: "nominal" });
      let steps = 0;
      while (model.step(1 / 60) && steps < 600) steps++;
      expect(steps).toBeLessThan(600);
      const angle = (name: string, axis: "x" | "z") => Math.abs(model.root.getObjectByName(name)?.rotation[axis] ?? NaN);
      return [angle("frame", "z") > 0, angle("plate", "x") > 0];
    };
    expect(settle("wristband-a")).toEqual([true, false]);
    expect(settle("wristband-b")).toEqual([false, true]);
    expect(settle("tray")).toEqual([false, false]);
  });
});
