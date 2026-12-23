"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus, Search } from "lucide-react";
import { styled } from "next-yak";
import { useMemo, useState } from "react";
import { Button } from "@/components/Button";
import type { Activity, ZoneConfig } from "@/lib/energy-planner/schema";
import {
  applyRepeatingDrag,
  filterActivities,
  getReorderedItems,
  type HardToStartSettings as HardToStartSettingsValue,
  sortRepeatingByZone,
} from "@/lib/energy-planner/utils";
import { Modal } from "../../Modal";
import { HardToStartSettings } from "../HardToStartSettings";
import { AvailableActivityCard } from "../PlannerActivityCard";
import { SortableItem } from "../SortableItem";

interface AvailableActivitiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableActivities: Activity[];
  repeatingActivities: Activity[];
  zones: ZoneConfig[];
  onOpenCreateActivity: (
    onCreatedWithType: (type: "one-off" | "repeating") => void,
  ) => void;
  onEditActivity: (activity: Activity) => void;
  onAddActivity: (activityId: string) => void;
  onReorderActivities: (activities: Activity[]) => void;
  onReorderRepeatingActivities: (activities: Activity[]) => void;
  onDeleteActivity: (activityId: string) => void;
  hardToStartSettings?: HardToStartSettingsValue;
  onChangeHardToStartSettings?: (settings: HardToStartSettingsValue) => void;
}

export function AvailableActivitiesModal({
  isOpen,
  onClose,
  availableActivities,
  repeatingActivities,
  zones,
  onOpenCreateActivity,
  onEditActivity,
  onAddActivity,
  onReorderActivities,
  onReorderRepeatingActivities,
  onDeleteActivity,
  hardToStartSettings,
  onChangeHardToStartSettings,
}: AvailableActivitiesModalProps) {
  const [activeTab, setActiveTab] = useState<"one-off" | "repeating">(
    "one-off",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activityToDelete, setActivityToDelete] = useState<Activity | null>(
    null,
  );

  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const newItems = getReorderedItems(availableActivities, event, (a) => a.id);

    if (newItems) {
      onReorderActivities(newItems);
    }
  };

  const sortedRepeatingActivities = useMemo(
    () => sortRepeatingByZone(repeatingActivities, zones),
    [repeatingActivities, zones],
  );

  const filteredAvailableActivities = useMemo(
    () => filterActivities(availableActivities, searchQuery),
    [availableActivities, searchQuery],
  );

  const filteredRepeatingActivities = useMemo(
    () => filterActivities(sortedRepeatingActivities, searchQuery),
    [sortedRepeatingActivities, searchQuery],
  );

  const handleRepeatingDragEnd = (event: DragEndEvent) => {
    const updated = applyRepeatingDrag(sortedRepeatingActivities, event, zones);
    if (updated) {
      onReorderRepeatingActivities(updated);
    }
  };

  const confirmDelete = () => {
    if (activityToDelete) {
      onDeleteActivity(activityToDelete.id);
      setActivityToDelete(null);
    }
  };

  const requestDelete = (activityId: string) => {
    const activity =
      availableActivities.find((a) => a.id === activityId) ||
      repeatingActivities.find((ra) => ra.id === activityId);
    if (activity) {
      setActivityToDelete(activity);
    }
  };

  return (
    <>
      <Modal
        description="Manage your unplanned activities."
        isOpen={isOpen}
        onClose={handleClose}
        title="Available Activities"
      >
        <ModalContent>
          <ModalActions>
            <Button
              leftIcon={<Plus size={18} />}
              onClick={() =>
                onOpenCreateActivity((type) =>
                  setActiveTab(type === "repeating" ? "repeating" : "one-off"),
                )
              }
            >
              New Activity
            </Button>
          </ModalActions>

          <TabList>
            <Tab
              $active={activeTab === "one-off"}
              onClick={() => setActiveTab("one-off")}
            >
              One-Off Activities
            </Tab>
            <Tab
              $active={activeTab === "repeating"}
              onClick={() => setActiveTab("repeating")}
            >
              Repeating Activities
            </Tab>
          </TabList>

          <SearchField>
            <SearchIcon aria-hidden="true">
              <Search size={18} />
            </SearchIcon>
            <SearchInput
              aria-label="Search activities by title or description"
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search activities…"
              type="search"
              value={searchQuery}
            />
          </SearchField>

          {activeTab === "one-off" && (
            <DndContext
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis]}
              onDragEnd={handleDragEnd}
              sensors={sensors}
            >
              <SortableContext
                items={filteredAvailableActivities.map((a) => a.id)}
                strategy={verticalListSortingStrategy}
              >
                {availableActivities.length === 0 ? (
                  <ModalEmptyState>
                    No one-off activities available. Create a new activity to
                    get started!
                  </ModalEmptyState>
                ) : filteredAvailableActivities.length === 0 ? (
                  <ModalEmptyState>
                    No one-off activities match &quot;{searchQuery.trim()}
                    &quot;.
                  </ModalEmptyState>
                ) : (
                  <ModalActivityList>
                    {filteredAvailableActivities.map((activity) => (
                      <SortableItem id={activity.id} key={activity.id}>
                        {({ dragHandleProps }) => (
                          <AvailableActivityCard
                            activity={activity}
                            dragHandleProps={dragHandleProps}
                            onAdd={onAddActivity}
                            onDelete={requestDelete}
                            onEdit={onEditActivity}
                          />
                        )}
                      </SortableItem>
                    ))}
                  </ModalActivityList>
                )}
              </SortableContext>
            </DndContext>
          )}

          {activeTab === "repeating" && (
            <DndContext
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis]}
              onDragEnd={handleRepeatingDragEnd}
              sensors={sensors}
            >
              <SortableContext
                items={filteredRepeatingActivities.map((a) => a.id)}
                strategy={verticalListSortingStrategy}
              >
                <ModalActivityList>
                  {sortedRepeatingActivities.length === 0 ? (
                    <ModalEmptyState>
                      No repeating activities configured.
                    </ModalEmptyState>
                  ) : filteredRepeatingActivities.length === 0 ? (
                    <ModalEmptyState>
                      No repeating activities match &quot;{searchQuery.trim()}
                      &quot;.
                    </ModalEmptyState>
                  ) : (
                    filteredRepeatingActivities.map((activity) => (
                      <SortableItem id={activity.id} key={activity.id}>
                        {({ dragHandleProps }) => (
                          <AvailableActivityCard
                            activity={activity}
                            dragHandleProps={dragHandleProps}
                            key={activity.id}
                            onDelete={requestDelete}
                            onEdit={onEditActivity}
                          />
                        )}
                      </SortableItem>
                    ))
                  )}
                </ModalActivityList>
              </SortableContext>
            </DndContext>
          )}

          {hardToStartSettings && onChangeHardToStartSettings ? (
            <Details>
              <summary>Hard-to-start nudges</summary>
              <HardToStartSettings
                onChange={onChangeHardToStartSettings}
                settings={hardToStartSettings}
              />
            </Details>
          ) : null}
        </ModalContent>
      </Modal>

      <Modal
        description="This action cannot be undone."
        isOpen={!!activityToDelete}
        onClose={() => setActivityToDelete(null)}
        showDescription
        title="Delete Activity?"
      >
        <div>
          <p>
            Are you sure you want to delete &quot;
            <strong>{activityToDelete?.title}</strong>&quot;?
          </p>
          <p style={{ marginTop: "8px", color: "var(--color-grey-500)" }}>
            This will permanently remove the activity
            {activityToDelete?.repeatConfig
              ? " and all its future occurrences"
              : ""}
            .
          </p>

          <ConfirmActions>
            <Button
              intent="secondary"
              onClick={() => setActivityToDelete(null)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button intent="danger" onClick={confirmDelete}>
              Delete
            </Button>
          </ConfirmActions>
        </div>
      </Modal>
    </>
  );
}

const Details = styled.details`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));

  & > summary {
    cursor: pointer;
    font-weight: 600;
    margin-bottom: 8px;
  }
`;

const ModalContent = styled.div`
  min-height: 200px;
`;

const ModalActions = styled.div`
  display: flex;
  justify-content: center;
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
`;

const ModalEmptyState = styled.div`
  text-align: center;
  color: var(--color-grey-500);
  padding: 32px;
  font-style: italic;
`;

const ModalActivityList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 16px;
`;

const SearchField = styled.div`
  position: relative;
  margin-bottom: 1rem;
`;

const SearchIcon = styled.span`
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  pointer-events: none;
  color: var(--color-grey-500);
`;

const SearchInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 0.5rem 0.5rem 0.5rem 2.5rem;
  border: 1px solid var(--color-grey-500);
  border-radius: 0.25rem;
  background: transparent;
  color: inherit;

  &::placeholder {
    color: var(--color-grey-500);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const TabList = styled.div`
    display: flex;
    gap: 1rem;
    border-bottom: 2px solid light-dark(var(--color-grey-200), var(--color-grey-700));
    margin-bottom: 1rem;
`;

const Tab = styled.button<{ $active?: boolean }>`
    background: none;
    border: none;
    padding: 0.5rem 1rem;
    font-weight: 600;
    color: ${({ $active }) =>
      $active
        ? "light-dark(var(--color-primary-700), var(--color-primary-100))"
        : "light-dark(var(--color-grey-600), var(--color-grey-400))"};
    border-bottom: 2px solid ${({ $active }) =>
      $active ? "var(--color-primary-600)" : "transparent"};
    margin-bottom: -2px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
        color: light-dark(var(--color-primary-800), var(--color-primary-200));
    }
`;

const ConfirmActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 24px;
`;
