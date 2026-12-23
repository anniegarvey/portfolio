"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, X } from "lucide-react";
import { keyframes, styled } from "next-yak";
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/Button";
import { Prose } from "../DocParts";
import { previewNodes, previewTitle } from "./previewContent";

const SHOW_DELAY_MS = 220;
const HIDE_DELAY_MS = 300;
const GAP = 8;
const VIEWPORT_MARGIN = 12;

interface PreviewActions {
  /** Show the floating preview beside a link, after an optional delay. */
  show: (id: string, anchor: HTMLElement, delay?: number) => void;
  /** Hide the floating preview, leaving time to move the pointer onto it. */
  hide: (delay?: number) => void;
  openSheet: (id: string, link: HTMLElement) => void;
}

const PreviewContext = createContext<PreviewActions | null>(null);

/**
 * Previews for the SectionLinks inside it. With a mouse or keyboard, a preview
 * floats beside the link and the link itself still jumps. On touch, a tap opens
 * the preview in a sheet at the bottom of the screen, with a button to jump.
 */
export function LinkPreviewProvider({ children }: { children: ReactNode }) {
  const [floating, setFloating] = useState<{
    id: string;
    anchor: HTMLElement;
  } | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const sheetLink = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const schedule = (action: () => void, delay: number) => {
    clearTimeout(timer.current);
    if (delay === 0) action();
    else timer.current = setTimeout(action, delay);
  };

  const actions: PreviewActions = {
    show: (id, anchor, delay = 0) =>
      schedule(() => setFloating({ id, anchor }), delay),
    hide: (delay = 0) => schedule(() => setFloating(null), delay),
    openSheet: (id, link) => {
      sheetLink.current = link;
      setSheetId(id);
    },
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <PreviewContext value={actions}>
      {children}
      {floating && (
        <FloatingPreview
          anchor={floating.anchor}
          id={floating.id}
          onHide={actions.hide}
          onKeep={() => clearTimeout(timer.current)}
        />
      )}
      <PreviewSheet id={sheetId} link={sheetLink} onChange={setSheetId} />
    </PreviewContext>
  );
}

/** A link to another part of the page that can be previewed first. */
export function SectionLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  const actions = useContext(PreviewContext);
  const touched = useRef(false);

  return (
    <DottedLink
      href={`#${to}`}
      onBlur={() => actions?.hide()}
      onClick={(e) => {
        // `detail` is 0 when a keyboard or screen reader follows the link.
        if (actions && touched.current && e.detail > 0) {
          e.preventDefault();
          actions.openSheet(to, e.currentTarget);
          return;
        }
        actions?.hide();
      }}
      onFocus={(e) => {
        if (!touched.current && e.currentTarget.matches(":focus-visible")) {
          actions?.show(to, e.currentTarget);
        }
      }}
      onPointerDown={(e) => {
        touched.current = e.pointerType === "touch";
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          actions?.show(to, e.currentTarget, SHOW_DELAY_MS);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") actions?.hide(HIDE_DELAY_MS);
      }}
    >
      {children}
    </DottedLink>
  );
}

/**
 * Hidden from assistive tech and the tab order: it only repeats what the link
 * leads to, and following the link is the quicker way there without a mouse.
 */
function FloatingPreview({
  id,
  anchor,
  onHide,
  onKeep,
}: {
  id: string;
  anchor: HTMLElement;
  onHide: (delay?: number) => void;
  onKeep: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Placed in page coordinates, so it scrolls with the link it belongs to.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new id changes the preview's height
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const link = anchor.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const maxLeft = clientWidth - box.offsetWidth - VIEWPORT_MARGIN;
    const left = Math.max(VIEWPORT_MARGIN, Math.min(link.left, maxLeft));
    const above = link.top - box.offsetHeight - GAP;
    const below = link.bottom + GAP;
    const fitsBelow =
      below + box.offsetHeight <= clientHeight - VIEWPORT_MARGIN;
    const top = fitsBelow || above < VIEWPORT_MARGIN ? below : above;
    box.style.left = `${left + window.scrollX}px`;
    box.style.top = `${top + window.scrollY}px`;
  }, [anchor, id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onHide();
    };
    const onJump = () => onHide();
    document.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onJump);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", onJump);
    };
  }, [onHide]);

  return createPortal(
    <Floating
      aria-hidden="true"
      data-testid="link-preview"
      onPointerEnter={onKeep}
      onPointerLeave={() => onHide(HIDE_DELAY_MS)}
      ref={ref}
    >
      <FloatingHeader>
        <FloatingTitle>{previewTitle(id)}</FloatingTitle>
        <FloatingJump href={`#${id}`} tabIndex={-1}>
          Go to section <ArrowRight size={14} />
        </FloatingJump>
      </FloatingHeader>
      <FloatingBody key={id}>
        <Prose
          ref={(el) => {
            el?.replaceChildren(...previewNodes(id));
            for (const link of el?.querySelectorAll("a") ?? [])
              link.tabIndex = -1;
          }}
        />
      </FloatingBody>
    </Floating>,
    document.body,
  );
}

function PreviewSheet({
  id,
  link,
  onChange,
}: {
  id: string | null;
  /** The tapped link, which gets focus back when the sheet closes. */
  link: RefObject<HTMLElement | null>;
  onChange: (id: string | null) => void;
}) {
  const jumpTo = useRef<string | null>(null);

  return (
    <Dialog.Root
      onOpenChange={(open) => !open && onChange(null)}
      open={id !== null}
    >
      <Dialog.Portal>
        <Overlay />
        <Sheet
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            const target = jumpTo.current;
            jumpTo.current = null;
            e.preventDefault();
            // Jump only now that the page can scroll again.
            if (target) jump(target);
            else link.current?.focus();
          }}
        >
          <SheetHeader>
            <SheetTitle>{id && previewTitle(id)}</SheetTitle>
            <Dialog.Close asChild>
              <Button
                aria-label="Close preview"
                intent="secondary"
                size="icon"
                variant="ghost"
              >
                <X aria-hidden="true" size={20} />
              </Button>
            </Dialog.Close>
          </SheetHeader>
          {id && (
            <SheetBody key={id}>
              <Prose
                ref={(el) => {
                  if (!el) return;
                  el.replaceChildren(...previewNodes(id));
                  // A dotted link in the sheet previews in place, like one
                  // on the page.
                  const onClick = (e: MouseEvent) => {
                    const href = (e.target as Element)
                      .closest("a")
                      ?.getAttribute("href");
                    if (!href?.startsWith("#")) return;
                    e.preventDefault();
                    onChange(href.slice(1));
                  };
                  el.addEventListener("click", onClick);
                  return () => el.removeEventListener("click", onClick);
                }}
              />
            </SheetBody>
          )}
          <SheetFooter>
            <Button
              fullWidth
              onClick={() => {
                jumpTo.current = id;
                onChange(null);
              }}
              size="sm"
            >
              Go to section
              <ArrowRight aria-hidden="true" size={16} />
            </Button>
          </SheetFooter>
        </Sheet>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function jump(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  if (window.location.hash === `#${id}`) target.scrollIntoView();
  else window.location.hash = id;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const DottedLink = styled.a`
  color: var(--doc-link, light-dark(var(--color-primary-700), var(--color-primary-300)));
  text-decoration: underline dotted 2px;
  text-underline-offset: 0.2em;
  border-radius: 3px;

  &:hover {
    background: color-mix(in oklch, currentColor 12%, transparent);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 2px;
  }
`;

const Floating = styled.div`
  position: absolute;
  z-index: 20;
  width: min(440px, calc(100vw - 24px));
  overflow: hidden;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  background: light-dark(var(--color-grey-50), var(--color-grey-900));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 12px;
  box-shadow: var(--elevation-md);
  font-size: 0.9rem;
`;

const FloatingHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 8px 8px 16px;
  border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
`;

const FloatingTitle = styled.span`
  font-weight: 600;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const FloatingJump = styled.a`
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));

  &:hover {
    background: light-dark(var(--color-primary-200), var(--color-primary-950));
  }
`;

const FloatingBody = styled.div`
  max-height: min(320px, 50vh);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 12px 16px;
`;

const Overlay = styled(Dialog.Overlay)`
  position: fixed;
  inset: 0;
  z-index: 30;
  background: rgba(0, 0, 0, 0.5);
  animation: fadeFromTransparent 200ms ease;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const slideUp = keyframes`
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
`;

const Sheet = styled(Dialog.Content)`
  position: fixed;
  inset: auto 0 0;
  z-index: 31;
  display: flex;
  flex-direction: column;
  max-width: 40rem;
  max-height: 75dvh;
  margin-inline: auto;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
  background: light-dark(var(--color-grey-50), var(--color-grey-900));
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 16px 16px 0 0;
  box-shadow: var(--elevation-lg);
  animation: ${slideUp} 240ms var(--ease-out);

  &:focus {
    outline: none;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const SheetHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 8px 8px 20px;
  border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
`;

const SheetTitle = styled(Dialog.Title)`
  font-size: 1.1rem;
  font-weight: 600;
  line-height: 1.3;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const SheetBody = styled.div`
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 16px 20px;
  font-size: 1rem;
`;

const SheetFooter = styled.div`
  padding: 12px 20px calc(12px + env(safe-area-inset-bottom));
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
`;
