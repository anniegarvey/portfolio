"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Download, Link2, Printer, Share2, Trash2, Upload } from "lucide-react";
import { styled } from "next-yak";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { getTodayDateString } from "@/lib/date";
import {
  countAnswers,
  exportMyMap,
  type MyMap,
  parseMyMap,
} from "@/lib/neurodiversity/traitMap/myMap";
import { ReplaceMap } from "./ReplaceMap";
import { ShareLink } from "./ShareLink";
import { useMyMap } from "./useMyMap";
import { useSharedMap } from "./useSharedMap";

const NOTE_MS = 5000;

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

/** Everything to do with a whole map: on paper, as a file or as a link. */
export function MapMenu() {
  const { map: ownMap, saved, save, remove } = useMyMap();
  const { isShared, sharedMap } = useSharedMap();
  const map = isShared ? sharedMap : ownMap;
  const hasAnswers = map !== null && Object.keys(map.answers).length > 0;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState<
    "share" | "delete" | "unreadable" | { replaceWith: MyMap }
  >();

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(""), NOTE_MS);
    return () => clearTimeout(timer);
  }, [note]);

  const importMap = (next: MyMap) => {
    setNote(
      save(next)
        ? `Imported ${countAnswers(next)}.`
        : "That couldn’t be saved in this browser.",
    );
    setAsking(undefined);
  };

  const readFile = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    if (!file) return;
    const next = parseMyMap(await file.text());
    // So that choosing the same file again counts as a change
    target.value = "";
    if (!next) setAsking("unreadable");
    else if (saved) setAsking({ replaceWith: next });
    else importMap(next);
  };

  const dialog = {
    onClose: () => setAsking(undefined),
    // The menu item that opened it has gone
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      triggerRef.current?.focus();
    },
  };

  return (
    <Wrapper data-no-print>
      <Menu.Root modal={false}>
        <Menu.Trigger asChild>
          <Button
            aria-label="Save or share"
            intent="secondary"
            leftIcon={<Share2 aria-hidden="true" size={18} />}
            ref={triggerRef}
          >
            <Label>Save or share</Label>
          </Button>
        </Menu.Trigger>
        <Menu.Portal>
          <Items align="end" collisionPadding={8} sideOffset={6}>
            <Item disabled={!hasAnswers} onSelect={() => setAsking("share")}>
              <Link2 aria-hidden="true" size={18} />
              Share as a link
            </Item>
            {/* After the menu has closed, so that it isn't on the paper */}
            <Item onSelect={() => setTimeout(() => window.print())}>
              <Printer aria-hidden="true" size={18} />
              Print
            </Item>
            <Line />
            <Item
              disabled={isShared ? !hasAnswers : !saved}
              onSelect={() => {
                download(map ? exportMyMap(map, getTodayDateString()) : saved);
                setNote("Exported the map.");
              }}
            >
              <Download aria-hidden="true" size={18} />
              Export as a file
            </Item>
            {!isShared && (
              <>
                <Item onSelect={() => inputRef.current?.click()}>
                  <Upload aria-hidden="true" size={18} />
                  Import a file
                </Item>
                <Line />
                <Item disabled={!saved} onSelect={() => setAsking("delete")}>
                  <Trash2 aria-hidden="true" size={18} />
                  Delete my map
                </Item>
              </>
            )}
          </Items>
        </Menu.Portal>
      </Menu.Root>
      <input
        accept=".json,application/json"
        aria-label="Trait map file"
        hidden
        onChange={readFile}
        ref={inputRef}
        type="file"
      />
      <Note role="status">{note}</Note>

      {map && <ShareLink {...dialog} isOpen={asking === "share"} map={map} />}

      <ReplaceMap
        {...dialog}
        onReplace={importMap}
        replaceWith={typeof asking === "object" ? asking.replaceWith : null}
      />

      <Modal
        {...dialog}
        description="That file isn’t a trait map this page can read. Choose one that was exported from here. Nothing has changed."
        isOpen={asking === "unreadable"}
        showDescription
        title="Can’t read that file"
      >
        <Button onClick={dialog.onClose}>OK</Button>
      </Modal>

      <Modal
        {...dialog}
        description="This deletes every answer saved in this browser, and can’t be undone. Files you’ve exported and links you’ve shared will still work."
        isOpen={asking === "delete"}
        showDescription
        title="Delete your map?"
      >
        <Choices>
          <Button
            intent="danger"
            onClick={() => {
              setNote(
                remove() ? "Deleted your map." : "That couldn’t be deleted.",
              );
              setAsking(undefined);
            }}
          >
            Delete my map
          </Button>
          <Button intent="secondary" onClick={dialog.onClose}>
            Keep it
          </Button>
        </Choices>
      </Modal>
    </Wrapper>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Wrapper = styled.div`
  position: relative;
  flex: none;
`;

/* The button keeps its name for screen readers */
const Label = styled.span`
  @media (max-width: 1099px) {
    display: none;
  }
`;

const Items = styled(Menu.Content)`
  z-index: 50;
  min-width: 200px;
  padding: var(--space-1);
  border: 1px solid var(--edge);
  border-radius: var(--radius-md);
  box-shadow: var(--elevation-md);
  background: light-dark(var(--surface), var(--color-grey-800));
`;

const Item = styled(Menu.Item)`
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
  padding-inline: var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--ink);
  cursor: pointer;
  outline: none;

  &[data-highlighted] {
    background: light-dark(var(--color-primary-700), var(--color-primary-300));
    color: light-dark(white, var(--color-primary-950));
  }

  &[data-disabled] {
    color: var(--ink-quiet);
    opacity: 0.6;
    cursor: default;
  }
`;

const Line = styled(Menu.Separator)`
  height: 1px;
  margin-block: var(--space-1);
  background: var(--divider);
`;

/* Over the page, so that nothing moves when it comes and goes */
const Note = styled.p`
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 3;
  width: max-content;
  max-width: 260px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--edge);
  border-radius: var(--radius-md);
  background: light-dark(var(--surface), var(--color-grey-800));

  &:empty {
    padding: 0;
    border: 0;
  }
`;

const Choices = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
`;
