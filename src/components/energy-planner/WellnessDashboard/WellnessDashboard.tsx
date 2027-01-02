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
  border-radius: var(--radius-lg);
  background-color: light-dark(var(--color-primary-50), var(--tint-card));
  border: 1px solid light-dark(var(--color-primary-100), var(--color-primary-900));
`;

const TileLabel = styled.span`
  font-size: var(--text-xs);
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ink-quiet);
`;

const TileValue = styled.span`
  font-size: var(--text-lg);
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SectionTitle = styled.h2`
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--ink);
  margin: 0;
`;

const Banner = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  background-color: light-dark(var(--color-grey-50), var(--tint-quiet));
  border: 1px solid var(--divider);
  border-radius: var(--radius-lg);
  padding: 16px 20px;
`;

const BannerTitle = styled.p`
  margin: 0 0 2px;
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--ink);
`;

const BannerText = styled.p`
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.45;
  color: var(--ink-quiet);
  max-width: 44rem;
`;

const EmptyState = styled.div`
  padding: 3rem 1rem;
  text-align: center;
`;

const EmptyStateText = styled.p`
  font-size: var(--text-md);
  color: var(--ink-quiet);
  max-width: 36rem;
  margin: 0 auto;
`;
