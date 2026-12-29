import { describe, expect, it } from "vitest";
import {
  constellation,
  dragView,
  fitView,
  groupRadius,
  limitView,
  MAX_ZOOM,
  namesThatFit,
  type Point,
  splitName,
  starPlace,
  toScreen,
  zoomView,
} from "./constellation";
import { loadTraitMap } from "./load";

const SIZE = { width: 1000, height: 600 };
const SEATS = [undefined, 0, 1, 2, 3, 4, 5, 6];
const NUMBERS = Array.from({ length: 25 }, (_, i) => i + 1);

const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe("where stars go", () => {
  // Saved maps and people's memories rely on these, so a change here moves
  // everyone's stars
  it("never changes", () => {
    expect([
      starPlace(1, 0),
      starPlace(2, 0),
      starPlace(25, 4),
      starPlace(1),
    ]).toMatchInlineSnapshot(`
      [
        {
          "x": 55,
          "y": -926,
        },
        {
          "x": -75,
          "y": -857,
        },
        {
          "x": -279,
          "y": 496,
        },
        {
          "x": 23,
          "y": 27,
        },
      ]
    `);
  });

  it("has room for 25 in every circle, with none touching", () => {
    const places = SEATS.flatMap((seat) =>
      NUMBERS.map((star) => starPlace(star, seat)),
    );
    const closest = Math.min(
      ...places.flatMap((a, i) => places.slice(0, i).map((b) => away(a, b))),
    );
    expect(places).toHaveLength(200);
    expect(closest).toBeGreaterThan(90);
  });
});

describe("the real constellation", () => {
  const groups = constellation(loadTraitMap());
  const trait = (id: string) =>
    groups.flatMap(({ traits }) => traits).find((item) => item.id === id);

  it("puts each trait inside its own domain's circle", () => {
    for (const group of groups) {
      for (const { place } of group.traits) {
        const own = away(place, group.centre);
        expect(own).toBeLessThan(groupRadius(group));
        for (const other of groups.filter((item) => item !== group)) {
          expect(away(place, other.centre)).toBeGreaterThan(own);
        }
      }
    }
  });

  it("puts related experiences in the middle", () => {
    expect(groups.at(-1)).toMatchObject({
      id: "related-experiences",
      centre: { x: 0, y: 0 },
    });
  });

  it("knows what each trait is related to", () => {
    expect(trait("monotropism")?.related).toContainEqual({
      id: "hyperfocus",
      relation: "Overlaps with",
    });
  });
});

describe("the view", () => {
  const places = [
    { x: -900, y: -500 },
    { x: 900, y: 700 },
  ];

  it("fits everything on the screen", () => {
    for (const size of [SIZE, { width: 390, height: 600 }]) {
      const view = fitView(places, size);
      for (const place of places) {
        const { x, y } = toScreen(view, size, place);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(size.width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(size.height);
      }
    }
  });

  it("copes with nothing to show", () => {
    const view = fitView([], SIZE);
    expect(view).toEqual({ centre: { x: 0, y: 0 }, zoom: 1 });
    expect(limitView(view, [], SIZE)).toBe(view);
  });

  it("zooms around the pointer", () => {
    const view = fitView(places, SIZE);
    const at = toScreen(view, SIZE, places[1]);
    const zoomed = zoomView(view, 2, SIZE, at);
    expect(zoomed.zoom).toBe(view.zoom * 2);
    expect(toScreen(zoomed, SIZE, places[1]).x).toBeCloseTo(at.x);
    expect(toScreen(zoomed, SIZE, places[1]).y).toBeCloseTo(at.y);
  });

  it("zooms around the middle without one", () => {
    const view = { centre: { x: 5, y: 6 }, zoom: 1 };
    expect(zoomView(view, 2, SIZE).centre).toEqual(view.centre);
  });

  it("moves with the pointer when dragged", () => {
    const view = { centre: { x: 0, y: 0 }, zoom: 0.5 };
    const place = { x: 100, y: 100 };
    const before = toScreen(view, SIZE, place);
    const after = toScreen(dragView(view, 30, -20), SIZE, place);
    expect([after.x - before.x, after.y - before.y]).toEqual([30, -20]);
  });

  it("can't lose the constellation, or zoom without end", () => {
    const lost = { centre: { x: 9999, y: -9999 }, zoom: 99 };
    expect(limitView(lost, places, SIZE)).toEqual({
      centre: { x: 900, y: -500 },
      zoom: MAX_ZOOM,
    });
    const tiny = limitView({ ...lost, zoom: 0.001 }, places, SIZE);
    expect(tiny.zoom).toBeCloseTo(fitView(places, SIZE).zoom * 0.8);
  });
});

describe("names", () => {
  it.each([
    ["Stimming", ["Stimming"]],
    ["Uncharacteristically", ["Uncharacteristically"]],
    ["Need for Predictability", ["Need for", "Predictability"]],
    ["Trouble Holding Things in Mind", ["Trouble Holding", "Things in Mind"]],
  ])("splits %s", (name, lines) => {
    expect(splitName(name)).toEqual(lines);
  });

  it("leaves out names that would cover something", () => {
    const box = (left: number) => ({
      left,
      right: left + 10,
      top: 0,
      bottom: 10,
    });
    const names = [{ box: box(0) }, { box: box(5) }, { box: box(12) }];
    expect(namesThatFit(names, [])).toEqual([names[0], names[2]]);
    expect(namesThatFit(names, [box(18)])).toEqual([names[0]]);
  });
});
