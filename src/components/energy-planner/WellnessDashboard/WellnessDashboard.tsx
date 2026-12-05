"use client";

import { Settings } from "lucide-react";
import { styled } from "next-yak";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { BurnoutSetupModal } from "@/components/energy-planner/BurnoutSetupModal";
import { BurnoutZoneBadge } from "@/components/energy-planner/BurnoutZoneBadge";
import { WellnessConfigModal } from "@/components/energy-planner/WellnessConfigModal";
import { getTodayDateString } from "@/lib/date";
import { useWellnessCheck } from "@/lib/wellness/context";
import { getPeriodForDate } from "@/lib/wellness/schedule";
import { buildTrends } from "@/lib/wellness/trends";
import { BurnoutChart } from "./BurnoutChart";
import { CapacityHistory } from "./CapacityHistory";
import { EntryHistory } from "./EntryHistory";
import { formatShortDate } from "./format";
import { MetricChart } from "./MetricChart";

export function WellnessDashboard() {
  const {
    config,
    entries,
    isLoading,
    isPending,
    deleteEntry,
    enableCheck,
    saveConfig,
  } = useWellnessCheck();
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isBurnoutSetupOpen, setIsBurnoutSetupOpen] = useState(false);
  const historyTitleId = useId();

  const series = useMemo(
    () => buildTrends(entries, config.metrics),
    [entries, config.metrics],
  );

  const oldestFirst = useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date)),
    [entries],
  );
  const newestFirst = useMemo(() => [...oldestFirst].reverse(), [oldestFirst]);

  if (isLoading) return null;

  const latest = newestFirst[0];
  const latestBurnout = newestFirst.find((e) => e.burnout)?.burnout;
  const nextDue = isPending
    ? "Due now"
    : (() => {
        const period = getPeriodForDate(config, getTodayDateString());
        return period ? formatShortDate(period.end) : undefined;
      })();

  return (
    <Dashboard>
      <DashboardActions>
        <Button
          aria-label="Configure wellness checks"
          intent="secondary"
          leftIcon={<Settings size={14} />}
          onClick={() => setIsConfigOpen(true)}
          size="sm"
          variant="outline"
        >
          Settings
        </Button>
      </DashboardActions>

      {!config.enabled && (
        <Banner>
          <BannerText>Wellness checks are turned off.</BannerText>
          <Button onClick={enableCheck} size="sm">
            Turn wellness checks back on
          </Button>
        </Banner>
      )}

      {config.enabled && !config.burnout && (
        <Banner>
          <div>
            <BannerTitle>Add a burnout check-in</BannerTitle>
            <BannerText>
              Tick burnout warning signs with each check, catch burnout earlier,
              and see your own recovery plan for the zone you&apos;re in.
            </BannerText>
          </div>
          <Button
            onClick={() => setIsBurnoutSetupOpen(true)}
            size="sm"
            variant="outline"
          >
            Set it up
          </Button>
        </Banner>
      )}

      {config.enabled && entries.length === 0 && (
        <EmptyState>
          <EmptyStateText>
            No wellness check entries yet. Complete a check on the Energy
            Planner to start tracking your trends.
          </EmptyStateText>
        </EmptyState>
      )}

      {latest && (
        <>
          <Overview aria-label="Overview">
            <Tile>
              <TileLabel>Checks logged</TileLabel>
              <TileValue>{entries.length}</TileValue>
            </Tile>
            <Tile>
              <TileLabel>Last check</TileLabel>
              <TileValue>{formatShortDate(latest.date)}</TileValue>
            </Tile>
            {config.enabled && nextDue && (
              <Tile>
                <TileLabel>Next check</TileLabel>
                <TileValue>{nextDue}</TileValue>
              </Tile>
            )}
            {latestBurnout && (
              <Tile>
                <TileLabel>Burnout zone</TileLabel>
                <TileValue>
                  <BurnoutZoneBadge zone={latestBurnout.zone} />
                </TileValue>
              </Tile>
            )}
          </Overview>

          <Section aria-label="Wellness trends">
            <SectionTitle>Trends</SectionTitle>
            <BurnoutChart burnout={config.burnout} entries={oldestFirst} />
            {series.map((s) => (
              <MetricChart key={s.metricId} series={s} />
            ))}
          </Section>

          <Section aria-labelledby={historyTitleId}>
            <SectionTitle id={historyTitleId}>History</SectionTitle>
            <EntryHistory
              entries={newestFirst}
              onDelete={config.enabled ? deleteEntry : undefined}
            />
          </Section>
        </>
      )}

      <CapacityHistory />

      <WellnessConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
      />
      <BurnoutSetupModal
        isOpen={isBurnoutSetupOpen}
        onClose={() => setIsBurnoutSetupOpen(false)}
        onSave={(burnout) => saveConfig({ ...config, burnout })}
      />
    </Dashboard>
  );
}

const Dashboard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding-bottom: 3rem;
`;

const DashboardActions = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-bottom: -1rem;
`;

const Overview = styled.section`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
`;

const Tile = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px;
  border-radius: 12px;
  background-color: light-dark(var(--color-primary-50), oklch(18% 0.03 270));
  border: 1px solid light-dark(var(--color-primary-100), var(--color-primary-900));
`;

const TileLabel = styled.span`
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const TileValue = styled.span`
  font-size: 1.25rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  color: light-dark(var(--color-grey-900), var(--color-grey-50));
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SectionTitle = styled.h2`
  font-size: 1.1rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-200));
  margin: 0;
`;

const Banner = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  background-color: light-dark(var(--color-grey-50), oklch(18% 0.02 270));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 12px;
  padding: 16px 20px;
`;

const BannerTitle = styled.p`
  margin: 0 0 2px;
  font-size: 0.95rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-800), var(--color-grey-100));
`;

const BannerText = styled.p`
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.45;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
  max-width: 44rem;
`;

const EmptyState = styled.div`
  padding: 3rem 1rem;
  text-align: center;
`;

const EmptyStateText = styled.p`
  font-size: 1rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
  max-width: 36rem;
  margin: 0 auto;
`;
