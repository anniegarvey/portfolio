import type { Metadata } from "next";
import { styled } from "next-yak";
import {
  AboutLayout,
  LinkCard,
  LinkCards,
} from "@/components/energy-planner/AboutLayout";
import { LIVE_APPS } from "@/components/Navigation/projects";
import { EARNING_RULES } from "@/lib/points/awards";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Points and games · Energy Planner",
};

const GAMES = LIVE_APPS.filter((app) => app.slug !== "energy-planner");

export default function PointsPage() {
  return (
    <AboutLayout backTo="about" title="Points and games">
      <h2>Earning points</h2>
      <Table>
        <thead>
          <tr>
            <th scope="col">What you do</th>
            <th scope="col">Points</th>
          </tr>
        </thead>
        <tbody>
          {EARNING_RULES.map((rule) => (
            <tr key={rule.action}>
              <td>{rule.action}</td>
              <td>{rule.points}</td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h2>Spending them</h2>
      <p>
        Points are one wallet shared by the games. Restarting any game makes
        every point you earn in the planner worth more, in all games. There are
        no streaks to keep up: nothing is lost if you take a break.
      </p>
      <LinkCards>
        {GAMES.map((game) => (
          <LinkCard href={game.href} key={game.slug} title={game.title}>
            {game.blurb}
            {game.slug === "drift" ? ". Free to play." : ""}
          </LinkCard>
        ))}
      </LinkCards>
    </AboutLayout>
  );
}

const Table = styled.table`
  width: 100%;
  margin-bottom: 1rem;
  border-collapse: collapse;
  font-size: 0.95rem;

  th,
  td {
    padding: 8px 6px;
    border-bottom: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
    text-align: left;
    vertical-align: top;
  }
`;
