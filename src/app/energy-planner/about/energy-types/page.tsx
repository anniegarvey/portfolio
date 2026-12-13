import type { Metadata } from "next";
import { styled } from "next-yak";
import { AboutLayout, CtaLink } from "@/components/energy-planner/AboutLayout";
import { EnergyTypeIcon } from "@/components/energy-planner/EnergyTypeIcon";
import { getEnergyTypeDescription } from "@/lib/energy-planner/capacityReadings";
import { DEFAULT_ENERGY_TYPES } from "@/lib/energy-planner/schema";

// biome-ignore lint/style/useComponentExportOnlyModules: Next.js metadata must be exported from the page
export const metadata: Metadata = {
  title: "Your energy types · Energy Planner",
};

const SPOON_DRAWER_URL =
  "https://neurodivergentinsights.com/the-neurodivergent-spoon-drawer-spoon-theory-for-adhders-and-autists/";

export default function EnergyTypesPage() {
  return (
    <AboutLayout backTo="about" title="Your energy types">
      <p>
        The planner is based on the neurodivergent spoon drawer from Dr Megan
        Anna Neff&apos;s work, including <i>The Autistic Burnout Workbook</i>:
        different kinds of energy that each run low on their own.{" "}
        <a href={SPOON_DRAWER_URL} rel="noopener noreferrer" target="_blank">
          Read her article on the spoon drawer
        </a>
        .
      </p>
      <p>
        It starts with the three kinds I, the person who made it, run low on
        most:
      </p>
      <Types>
        {DEFAULT_ENERGY_TYPES.map((type) => (
          <Type key={type.id}>
            <TypeName style={{ color: type.color }}>
              <EnergyTypeIcon size={16} type={type} />
              {type.label}
            </TypeName>
            {getEnergyTypeDescription(type)}
          </Type>
        ))}
      </Types>
      <p>
        Yours may be different. Many people also run low on Sensory energy
        (noise, light, crowds). Each type has a name, colour, icon, a short
        description, and questions to help you rate it on a foggy morning. Edit
        any of them, add your own, or remove ones you don&apos;t need. Wherever
        a type shows in the planner, its info button shows its description.
      </p>

      <CtaLink href="/energy-planner/settings">Change my energy types</CtaLink>
    </AboutLayout>
  );
}

const Types = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 10px;
  margin-bottom: 1rem;
`;

const Type = styled.div`
  padding: 10px 12px;
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 12px;
  font-size: 0.9rem;
`;

const TypeName = styled.span`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
  font-weight: 600;
`;
