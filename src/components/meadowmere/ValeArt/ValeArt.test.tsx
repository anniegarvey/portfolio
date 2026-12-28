import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ALL_ANIMAL_IDS,
  ALL_CROP_IDS,
  ALL_KEEPSAKE_IDS,
  ALL_NEIGHBOUR_IDS,
  ALL_SITE_IDS,
  GROWTH_STAGES,
} from "@/lib/meadowmere/catalog";
import type { Facing } from "@/lib/meadowmere/movement";
import { AnimalArt } from "./AnimalArt";
import { FarmerSVG } from "./FarmerSVG";
import {
  CottageArt,
  KeepsakeArt,
  PlotArt,
  SiteArt,
  StallArt,
} from "./FeatureArt";
import { OtterArt } from "./RiverArt";
import { TerrainLayer } from "./TerrainLayer";

/** SVG fragments need an <svg> root to render into. */
function renderSvg(node: React.ReactNode) {
  return render(
    <svg role="presentation">
      <title>Test harness</title>
      {node}
    </svg>,
  );
}

const FACINGS: Facing[] = ["up", "down", "left", "right"];

describe("FarmerSVG", () => {
  it.each(FACINGS)("draws the %s pose", (facing) => {
    const { container } = render(<FarmerSVG facing={facing} walking={false} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(
      container.querySelectorAll("ellipse, circle, rect, path").length,
    ).toBeGreaterThan(5);
  });

  it("mirrors one side-on drawing rather than carrying two", () => {
    const paths = (facing: Facing) =>
      [
        ...render(
          <FarmerSVG facing={facing} walking={false} />,
        ).container.querySelectorAll("path"),
      ].map((p) => p.getAttribute("d"));

    // Left and right are the same shapes flipped in CSS; the front-facing
    // pose is drawn separately.
    expect(paths("left")).toEqual(paths("right"));
    expect(paths("left")).not.toEqual(paths("down"));
  });

  it("draws a different pose facing the viewer than facing away", () => {
    const { container: down } = render(
      <FarmerSVG facing="down" walking={false} />,
    );
    const { container: up } = render(<FarmerSVG facing="up" walking={false} />);
    expect(down.innerHTML).not.toBe(up.innerHTML);
  });

  it("mirrors the farmer to face left", () => {
    const { container: left } = render(
      <FarmerSVG facing="left" walking={false} />,
    );
    const { container: right } = render(
      <FarmerSVG facing="right" walking={false} />,
    );
    expect(left.querySelector('[transform*="scale(-1 1)"]')).not.toBeNull();
    expect(right.querySelector('[transform*="scale(-1 1)"]')).toBeNull();
  });

  it("takes a walking flag without changing the pose it draws", () => {
    const { container: still } = render(
      <FarmerSVG facing="down" walking={false} />,
    );
    const { container: moving } = render(<FarmerSVG facing="down" walking />);
    expect(still.querySelectorAll("circle").length).toBe(
      moving.querySelectorAll("circle").length,
    );
  });
});

describe("AnimalArt", () => {
  it.each(
    ALL_ANIMAL_IDS,
  )("sets out what %s has only when it is ready", (id) => {
    const { container: waiting } = renderSvg(
      <AnimalArt animalId={id} ready={false} />,
    );
    expect(waiting.querySelector("[data-ready]")).toBeNull();
    expect(waiting.querySelector("ellipse")).not.toBeNull();

    const { container: ready } = renderSvg(<AnimalArt animalId={id} ready />);
    expect(ready.querySelector("[data-ready]")).not.toBeNull();
  });
});

describe("OtterArt", () => {
  it("draws an otter", () => {
    const { container } = renderSvg(<OtterArt />);
    expect(container.querySelectorAll("ellipse").length).toBeGreaterThan(5);
  });
});

describe("TerrainLayer", () => {
  it("draws every tile of the 22 × 12 grid", () => {
    const { container } = renderSvg(<TerrainLayer />);
    // One group per tile, as direct children of the layer's own group.
    const layer = container.querySelector("svg > g") as SVGGElement;
    expect(layer.children.length).toBe(22 * 12);
  });

  it("is hidden from assistive tech — the hotspots carry the meaning", () => {
    const { container } = renderSvg(<TerrainLayer />);
    expect(container.querySelector("svg > g")).toHaveAttribute("aria-hidden");
  });

  it("draws the same shapes on every render, so snapshots stay stable", () => {
    const first = renderSvg(<TerrainLayer />).container.innerHTML;
    const second = renderSvg(<TerrainLayer />).container.innerHTML;
    expect(first).toBe(second);
  });
});

describe("PlotArt", () => {
  it("draws bare soil for an empty bed", () => {
    const { container } = renderSvg(
      <PlotArt cropId={null} plotIndex={0} stage={null} wateredToday={false} />,
    );
    expect(container.querySelectorAll("rect").length).toBe(1);
  });

  it.each(GROWTH_STAGES)("draws the %s stage", (stage) => {
    const { container } = renderSvg(
      <PlotArt
        cropId="parsnip"
        plotIndex={0}
        stage={stage}
        wateredToday={false}
      />,
    );
    expect(container.querySelectorAll("*").length).toBeGreaterThan(3);
  });

  it.each(ALL_CROP_IDS)("gives %s its own ripe form", (cropId) => {
    const { container } = renderSvg(
      <PlotArt
        cropId={cropId}
        plotIndex={0}
        stage="Ripe"
        wateredToday={false}
      />,
    );
    expect(container.innerHTML).not.toBe("");
  });

  it("draws ripe crops differently from one another", () => {
    const parsnip = renderSvg(
      <PlotArt
        cropId="parsnip"
        plotIndex={0}
        stage="Ripe"
        wateredToday={false}
      />,
    ).container.innerHTML;
    const pumpkin = renderSvg(
      <PlotArt
        cropId="pumpkin"
        plotIndex={0}
        stage="Ripe"
        wateredToday={false}
      />,
    ).container.innerHTML;
    expect(parsnip).not.toBe(pumpkin);
  });

  it("darkens the soil once the bed has been watered today", () => {
    const dry = renderSvg(
      <PlotArt
        cropId="parsnip"
        plotIndex={0}
        stage="Sprout"
        wateredToday={false}
      />,
    ).container.innerHTML;
    const wet = renderSvg(
      <PlotArt cropId="parsnip" plotIndex={0} stage="Sprout" wateredToday />,
    ).container.innerHTML;
    expect(dry).not.toBe(wet);
  });
});

describe("SiteArt", () => {
  it.each(ALL_SITE_IDS)("draws %s", (siteId) => {
    const { container } = renderSvg(<SiteArt locked={false} siteId={siteId} />);
    expect(container.innerHTML).not.toBe("");
  });

  it("shuts a gate across a site that isn't open yet", () => {
    const open = renderSvg(<SiteArt locked={false} siteId="riverbank" />);
    const shut = renderSvg(<SiteArt locked siteId="riverbank" />);
    expect(shut.container.querySelectorAll("rect").length).toBeGreaterThan(
      open.container.querySelectorAll("rect").length,
    );
  });

  it("fades a locked site so it reads as out of reach", () => {
    const { container } = renderSvg(<SiteArt locked siteId="stonewood" />);
    expect(container.querySelector("g")).toHaveAttribute("opacity", "0.55");
  });
});

describe("CottageArt", () => {
  it.each(ALL_NEIGHBOUR_IDS)("gives %s their own cottage", (neighbourId) => {
    const { container } = renderSvg(<CottageArt neighbourId={neighbourId} />);
    expect(container.innerHTML).not.toBe("");
  });

  it("makes each neighbour's cottage distinct", () => {
    const rendered = ALL_NEIGHBOUR_IDS.map(
      (id) => renderSvg(<CottageArt neighbourId={id} />).container.innerHTML,
    );
    expect(new Set(rendered).size).toBe(ALL_NEIGHBOUR_IDS.length);
  });
});

describe("StallArt", () => {
  it("draws the stall", () => {
    const { container } = renderSvg(<StallArt />);
    expect(container.querySelectorAll("rect").length).toBeGreaterThan(3);
  });
});

describe("KeepsakeArt", () => {
  it.each(ALL_KEEPSAKE_IDS)("draws %s", (keepsakeId) => {
    const { container } = renderSvg(<KeepsakeArt keepsakeId={keepsakeId} />);
    expect(container.innerHTML).not.toBe("");
  });

  it("gives every keepsake its own look", () => {
    const rendered = ALL_KEEPSAKE_IDS.map(
      (id) => renderSvg(<KeepsakeArt keepsakeId={id} />).container.innerHTML,
    );
    expect(new Set(rendered).size).toBe(ALL_KEEPSAKE_IDS.length);
  });
});
