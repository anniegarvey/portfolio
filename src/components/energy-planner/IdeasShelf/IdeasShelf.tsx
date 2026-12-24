"use client";

import { useDraggable } from "@dnd-kit/core";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { ChevronDown, ChevronUp, Clock, Inbox } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/Select";
import { useEnergyPlanner } from "@/lib/energy-planner/context";
import { IDEA_SORT_KEY } from "@/lib/energy-planner/preferences";
import type { Activity } from "@/lib/energy-planner/schema";
import {
  formatIdeaAge,
  IDEA_DRAG_PREFIX,
  type IdeaSort,
  sortIdeas,
} from "@/lib/energy-planner/utils";
import { Modal } from "../../Modal";
import {
  AvailableActivityCard,
  type DragHandleProps,
} from "../PlannerActivityCard";

const SORT_LABELS: Record<string, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  "least-energy": "Least energy first",
  "most-energy": "Most energy first",
};

const PAGE_SIZE_STORAGE_KEY = "energy-planner-ideas-per-page";
// "0" shows them all
const PAGE_SIZES = ["5", "10", "20", "0"];
const DEFAULT_PAGE_SIZE = 5;

function loadPageSize(): number {
  try {
    const stored = localStorage.getItem(PAGE_SIZE_STORAGE_KEY);
    return stored && PAGE_SIZES.includes(stored)
      ? Number(stored)
      : DEFAULT_PAGE_SIZE;
  } catch {
    return DEFAULT_PAGE_SIZE;
  }
}

function loadSort(): IdeaSort {
  try {
    return (localStorage.getItem(IDEA_SORT_KEY) as IdeaSort) || "newest";
  } catch {
    return "newest";
  }
}

// Each helper once (ignoring case), from the ideas that use it
function getIdeaHelpers(ideas: Activity[]): string[] {
  const helpers = new Map<string, string>();
  for (const helper of ideas.flatMap((idea) => idea.helpers ?? [])) {
    const key = helper.toLowerCase();
    if (!helpers.has(key)) helpers.set(key, helper);
  }
  return [...helpers.values()];
}

interface IdeasShelfProps {
  ideas: Activity[];
  onEditActivity: (activity: Activity) => void;
  // Held by the day planner, so it lasts across days until the page reloads
  minimised: boolean;
  onMinimisedChange: (minimised: boolean) => void;
  // Opens the full list, repeating activities included
  onOpenAllActivities?: () => void;
}

// Unplanned one-offs, kept in view on the day plan so they aren't forgotten.
// They're planned by dragging them into a zone.
export function IdeasShelf({
  ideas,
  onEditActivity,
  minimised,
  onMinimisedChange,
  onOpenAllActivities,
}: IdeasShelfProps) {
  const headingId = useId();
  const contentId = useId();
  const { removeActivity } = useEnergyPlanner();
  const [ideaToDelete, setIdeaToDelete] = useState<Activity | null>(null);
  const [storedSort, setStoredSort] = useState<IdeaSort>(loadSort);
  const [pageSize, setPageSize] = useState(loadPageSize);
  const [page, setPage] = useState(0);
  const helpers = getIdeaHelpers(ideas);
  // A remembered helper may now be spelt differently on the ideas using it
  const storedHelper = helpers.find(
    (h) => `helper:${h}`.toLowerCase() === storedSort.toLowerCase(),
  );
  const sort: IdeaSort = storedHelper
    ? `helper:${storedHelper}`
    : storedSort in SORT_LABELS
      ? storedSort
      : "newest";
  const now = new Date();
  const sorted = sortIdeas(ideas, sort);
  const pageCount =
    pageSize === 0 ? 1 : Math.max(1, Math.ceil(sorted.length / pageSize));
  // Planning or deleting the last idea on a page drops back a page
  const currentPage = Math.min(page, pageCount - 1);
  const shown =
    pageSize === 0
      ? sorted
      : sorted.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const handlePageSizeChange = (value: string) => {
    setPageSize(Number(value));
    setPage(0);
    try {
      localStorage.setItem(PAGE_SIZE_STORAGE_KEY, value);
    } catch {
      // Remembering the page size is only a convenience
    }
  };

  const handleSortChange = (value: string) => {
    setStoredSort(value as IdeaSort);
    setPage(0);
    try {
      localStorage.setItem(IDEA_SORT_KEY, value);
    } catch {
      // Remembering the sort is only a convenience
    }
  };

  const confirmDelete = () => {
    if (ideaToDelete) removeActivity(ideaToDelete.id);
    setIdeaToDelete(null);
  };

  const requestDelete = (id: string) =>
    setIdeaToDelete(ideas.find((idea) => idea.id === id) ?? null);

  return (
    <Shelf aria-labelledby={headingId} data-testid="ideas-shelf">
      <Header>
        <TitleRow>
          <Heading id={headingId}>
            <Inbox aria-hidden size={16} />
            Waiting to be planned ({ideas.length})
          </Heading>
          <Button
            aria-controls={contentId}
            aria-expanded={!minimised}
            aria-label={minimised ? "Show ideas" : "Minimise ideas"}
            onClick={() => onMinimisedChange(!minimised)}
            size="icon"
            title={minimised ? "Show ideas" : "Minimise ideas"}
            variant="ghost"
          >
            {minimised ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </Button>
          {onOpenAllActivities ? (
            <Button
              intent="secondary"
              onClick={onOpenAllActivities}
              size="sm"
              variant="outline"
            >
              All activities
            </Button>
          ) : null}
        </TitleRow>
        {!minimised && ideas.length > 1 ? (
          <Select onValueChange={handleSortChange} value={sort}>
            <SortTrigger aria-label="Sort ideas">
              <SelectValue />
            </SortTrigger>
            <SelectContent>
              {Object.entries(SORT_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
              {helpers.map((helper) => (
                <SelectItem key={helper} value={`helper:${helper}`}>
                  {helper} first
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </Header>
      <div hidden={minimised} id={contentId}>
        {ideas.length === 0 ? (
          <Empty>
            Ideas you jot down wait here until you drag them into the day.
          </Empty>
        ) : (
          <List>
            {shown.map((idea) => (
              <DraggableIdea
                age={formatIdeaAge(idea.createdAt, now)}
                idea={idea}
                key={idea.id}
                onDelete={requestDelete}
                onEdit={onEditActivity}
              />
            ))}
          </List>
        )}
        {ideas.length > DEFAULT_PAGE_SIZE ? (
          <Pager aria-label="Pages of ideas">
            <Button
              disabled={currentPage === 0}
              intent="secondary"
              onClick={() => setPage(currentPage - 1)}
              size="sm"
              variant="ghost"
            >
              Previous
            </Button>
            <PageStatus aria-live="polite">
              Page {currentPage + 1} of {pageCount}
            </PageStatus>
            <Button
              disabled={currentPage >= pageCount - 1}
              intent="secondary"
              onClick={() => setPage(currentPage + 1)}
              size="sm"
              variant="ghost"
            >
              Next
            </Button>
            <Select
              onValueChange={handlePageSizeChange}
              value={String(pageSize)}
            >
              <PageSizeTrigger aria-label="Ideas a page">
                <SelectValue />
              </PageSizeTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={size}>
                    {size === "0" ? "Show all" : `${size} a page`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Pager>
        ) : null}
      </div>
      <Modal
        description="This can't be undone."
        isOpen={!!ideaToDelete}
        onClose={() => setIdeaToDelete(null)}
        showDescription
        title="Delete idea?"
      >
        <p>
          Delete &ldquo;<strong>{ideaToDelete?.title}</strong>&rdquo; from your
          ideas?
        </p>
        <ConfirmActions>
          <Button
            intent="secondary"
            onClick={() => setIdeaToDelete(null)}
            variant="outline"
          >
            Cancel
          </Button>
          <Button intent="danger" onClick={confirmDelete}>
            Delete
          </Button>
        </ConfirmActions>
      </Modal>
    </Shelf>
  );
}

function DraggableIdea({
  idea,
  age,
  onEdit,
  onDelete,
}: {
  idea: Activity;
  age: string;
  onEdit: (activity: Activity) => void;
  onDelete: (activityId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } =
    useDraggable({ id: `${IDEA_DRAG_PREFIX}${idea.id}` });

  // The whole card is measured for the drag overlay; only the grip starts it
  return (
    <IdeaItem $isDragging={isDragging} ref={setNodeRef}>
      <IdeaCard
        activity={idea}
        age={age}
        dragHandleProps={{ attributes, listeners, ref: setActivatorNodeRef }}
        onDelete={onDelete}
        onEdit={onEdit}
      />
    </IdeaItem>
  );
}

// Also drawn under the pointer while dragging
export function IdeaCard({
  activity,
  age,
  onEdit,
  onDelete,
  dragHandleProps,
}: {
  activity: Activity;
  age: string;
  onEdit: (activity: Activity) => void;
  // Left out of the copy drawn while dragging
  onDelete?: (activityId: string) => void;
  dragHandleProps: DragHandleProps;
}) {
  return (
    <AvailableActivityCard
      activity={activity}
      dragHandleProps={dragHandleProps}
      dragLabel={`Drag into the day: ${activity.title}`}
      meta={
        <Age>
          <Clock aria-hidden size={12} />
          <VisuallyHidden>Waiting:</VisuallyHidden>
          {age}
        </Age>
      }
      onDelete={onDelete}
      onEdit={onEdit}
      showHelpers
    />
  );
}

const Shelf = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const Heading = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-700), var(--color-grey-200));

  svg {
    color: light-dark(var(--color-primary-600), var(--color-primary-300));
  }
`;

const SortTrigger = styled(SelectTrigger)`
  width: auto;
  min-width: 180px;
`;

const List = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: 8px;
`;

const Pager = styled.nav`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
`;

const PageStatus = styled.span`
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const PageSizeTrigger = styled(SelectTrigger)`
  width: auto;
  margin-left: auto;
`;

const IdeaItem = styled.div<{ $isDragging: boolean }>`
  opacity: ${({ $isDragging }) => ($isDragging ? 0.4 : 1)};
`;

const Age = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: center;
  font-size: 0.75rem;
  white-space: nowrap;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Empty = styled.p`
  margin: 0;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const ConfirmActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
`;
