"use client";

import { Download, Trash2, Upload } from "lucide-react";
import { styled } from "next-yak";
import { type ChangeEvent, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { getTodayDateString } from "@/lib/date";
import {
  exportMyMap,
  type MyMap,
  parseMyMap,
} from "@/lib/neurodiversity/traitMap/myMap";

interface MyMapFileProps {
  /** Null when what's saved can't be read. */
  map: MyMap | null;
  saved: string;
  /** Both say whether they worked. */
  onImport: (map: MyMap) => boolean;
  onDelete: () => boolean;
}

function download(text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `my-trait-map-${getTodayDateString()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function countAnswers(map: MyMap) {
  const count = Object.keys(map.answers).length;
  return count === 1 ? "1 answer" : `${count} answers`;
}

/** Exports the visitor's map as a file, imports one, and deletes the map. */
export function MyMapFile({ map, saved, onImport, onDelete }: MyMapFileProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [asking, setAsking] = useState<"delete" | { replaceWith: MyMap }>();

  const importMap = (next: MyMap) => {
    setMessage(onImport(next) ? `Imported ${countAnswers(next)}.` : "");
    setAsking(undefined);
  };

  const readFile = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    if (!file) return;
    const next = parseMyMap(await file.text());
    // So that choosing the same file again counts as a change
    target.value = "";
    if (!next) {
      setMessage(
        "That file isn’t a trait map this page can read. Choose one that was exported from here. Nothing has changed.",
      );
    } else if (saved) setAsking({ replaceWith: next });
    else importMap(next);
  };

  return (
    <Section aria-labelledby="your-map">
      {/* biome-ignore lint/correctness/useUniqueElementIds: the page links to it */}
      <h2 id="your-map" ref={headingRef} tabIndex={-1}>
        Keep, move or delete your map
      </h2>
      <p>
        Clearing your browser’s data deletes your map. Export it to keep a copy,
        or to import it in another browser. The file holds your answers, so
        treat it as private.
      </p>
      <Buttons>
        <Button
          disabled={!saved}
          intent="secondary"
          leftIcon={<Download aria-hidden="true" size={18} />}
          onClick={() => {
            download(map ? exportMyMap(map, getTodayDateString()) : saved);
            setMessage("Exported your map.");
          }}
          variant="outline"
        >
          Export
        </Button>
        <Button
          intent="secondary"
          leftIcon={<Upload aria-hidden="true" size={18} />}
          onClick={() => inputRef.current?.click()}
          variant="outline"
        >
          Import
        </Button>
        <Button
          disabled={!saved}
          intent="secondary"
          leftIcon={<Trash2 aria-hidden="true" size={18} />}
          onClick={() => setAsking("delete")}
          variant="outline"
        >
          Delete
        </Button>
        <input
          accept=".json,application/json"
          aria-label="Trait map file"
          hidden
          onChange={readFile}
          ref={inputRef}
          type="file"
        />
      </Buttons>
      <Message role="status">{message}</Message>

      <Modal
        description="This deletes every answer saved in this browser, and can’t be undone. Files you’ve exported stay where they are."
        isOpen={asking === "delete"}
        onClose={() => setAsking(undefined)}
        onCloseAutoFocus={(event) => {
          if (saved) return;
          // The Delete button that had focus is disabled now
          event.preventDefault();
          headingRef.current?.focus();
        }}
        showDescription
        title="Delete your map?"
      >
        <Buttons>
          <Button
            intent="danger"
            onClick={() => {
              setMessage(onDelete() ? "Deleted your map." : "");
              setAsking(undefined);
            }}
          >
            Delete my map
          </Button>
          <Button intent="secondary" onClick={() => setAsking(undefined)}>
            Keep it
          </Button>
        </Buttons>
      </Modal>

      <Modal
        description="The map saved in this browser will be replaced by the one in the file. This can’t be undone, so export the current one first if you want to keep it."
        isOpen={typeof asking === "object"}
        onClose={() => setAsking(undefined)}
        showDescription
        title="Replace your map?"
      >
        <Buttons>
          <Button
            onClick={() =>
              typeof asking === "object" && importMap(asking.replaceWith)
            }
          >
            Replace my map
          </Button>
          <Button intent="secondary" onClick={() => setAsking(undefined)}>
            Keep the current one
          </Button>
        </Buttons>
      </Modal>
    </Section>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 65ch;
  scroll-margin-top: 24px;

  h2 {
    font-size: 1.4rem;
    line-height: 1.25;
  }

  h2:focus {
    outline: none;
  }
`;

/* Takes no space until there's something to say */
const Message = styled.p`
  &:empty {
    margin-top: -14px;
  }
`;

const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
`;
