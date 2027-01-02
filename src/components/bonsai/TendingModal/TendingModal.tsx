"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { X } from "lucide-react";
import { keyframes, styled } from "next-yak";
import { useLayoutEffect, useRef } from "react";
import { AdvanceDayButton } from "@/components/bonsai/AdvanceDayButton";
import { TreeView } from "@/components/bonsai/TreeView";
import type { TreeFrame } from "@/lib/bonsai/backdrop";
import { useBonsai } from "@/lib/bonsai/context";
import type { BonsaiTree } from "@/lib/bonsai/schema";
import { SPECIES_CONFIG } from "@/lib/bonsai/speciesConfig";

interface TendingModalProps {
  tree: BonsaiTree | null;
  /** Where the tree stands in the garden; see TreeView. */
  gardenFrame?: TreeFrame | null;
  onClose: () => void;
  onNavigateToShop: (itemId: string) => void;
}

export function TendingModal({
  tree,
  gardenFrame,
  onClose,
  onNavigateToShop,
}: TendingModalProps) {
  const { demoMode } = useBonsai();

  // What opened the view, to give the focus back on closing (see Modal).
  // Leaving for the shop is the exception: the shop card takes it instead.
  const isOpen = tree !== null;
  const openerRef = useRef<Element | null>(null);
  const leavingForShopRef = useRef(false);
  useLayoutEffect(() => {
    if (!isOpen) return;
    openerRef.current = document.activeElement;
    leavingForShopRef.current = false;
  }, [isOpen]);

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    if (leavingForShopRef.current) return;
    if (openerRef.current instanceof HTMLElement) openerRef.current.focus();
  };

  const handleNavigateToShop = (itemId: string) => {
    leavingForShopRef.current = true;
    onNavigateToShop(itemId);
  };

  return (
    <Dialog.Root onOpenChange={(open) => !open && onClose()} open={isOpen}>
      <Dialog.Portal>
        <Overlay />
        <Content
          aria-describedby={undefined}
          onCloseAutoFocus={handleCloseAutoFocus}
        >
          <VisuallyHidden.Root asChild>
            <Dialog.Title>
              {tree
                ? `Tending ${tree.name ?? SPECIES_CONFIG[tree.speciesId].label}`
                : "Tending tree"}
            </Dialog.Title>
          </VisuallyHidden.Root>

          <Header>
            <Dialog.Close asChild>
              <CloseButton aria-label="Close" type="button">
                <X size={20} />
              </CloseButton>
            </Dialog.Close>
          </Header>

          <Body>
            {tree && (
              <TreeView
                gardenFrame={gardenFrame}
                onNavigateToShop={handleNavigateToShop}
                tree={tree}
              />
            )}
            {demoMode && (
              <AdvanceDayRow>
                <AdvanceDayButton />
              </AdvanceDayRow>
            )}
          </Body>
        </Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ─── Animations ───────────────────────────────────────────────────────────────

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const slideIn = keyframes`
  from { opacity: 0; transform: translate(-50%, -48%); }
  to { opacity: 1; transform: translate(-50%, -50%); }
`;

// ─── Styles ───────────────────────────────────────────────────────────────────

const Overlay = styled(Dialog.Overlay)`
  position: fixed;
  inset: 0;
  z-index: 50;
  background: light-dark(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.6));
  animation: ${fadeIn} 150ms ease;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Content = styled(Dialog.Content)`
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 51;
  width: min(520px, calc(100vw - 2rem));
  max-height: calc(100vh - 4rem);
  overflow-y: auto;
  background: light-dark(var(--color-grey-50), var(--color-grey-900));
  border: 1px solid var(--divider);
  border-radius: var(--radius-lg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
  animation: ${slideIn} 150ms ease;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  &:focus-visible {
    outline: none;
  }
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.75rem 1rem 0;
`;

const Body = styled.div`
  padding: 0.5rem 1.5rem 1.5rem;
`;

const CloseButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  background: none;
  border: none;
  color: var(--ink-quiet);
  cursor: pointer;
  border-radius: var(--radius-md);
  padding: 0.3rem;
  transition: color 150ms ease, background 150ms ease;

  &:hover {
    color: var(--ink);
    background: light-dark(var(--color-grey-100), var(--color-grey-800));
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const AdvanceDayRow = styled.div`
  display: flex;
  justify-content: center;
  margin-top: 0.75rem;
`;
