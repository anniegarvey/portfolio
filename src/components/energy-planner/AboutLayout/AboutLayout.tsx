import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { styled } from "next-yak";
import type { ReactNode } from "react";
import { MaxWidthWrapper } from "@/components/MaxWidthWrapper";
import { PageHeader, PageTitle } from "@/components/PageHeader";

/** The shared frame for the Energy Planner's About page and the pages it links to. */
export function AboutLayout({
  title,
  backTo,
  children,
}: {
  title: string;
  backTo: "planner" | "about";
  children: ReactNode;
}) {
  return (
    <MaxWidthWrapper as="main">
      <BackLink
        href={
          backTo === "planner" ? "/energy-planner" : "/energy-planner/about"
        }
      >
        <ArrowLeft aria-hidden="true" size={18} />
        {backTo === "planner" ? "Energy Planner" : "About"}
      </BackLink>
      <PageHeader>
        <PageTitle>{title}</PageTitle>
      </PageHeader>
      <Prose>{children}</Prose>
    </MaxWidthWrapper>
  );
}

export function LinkCard({
  href,
  title,
  children,
}: {
  href: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card href={href}>
      <CardTitle>{title}</CardTitle>
      {children}
    </Card>
  );
}

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  color: light-dark(var(--color-primary-700), var(--color-primary-400));
  text-decoration: none;
  margin-top: 24px;
  transition: color 0.2s;

  &:hover {
    color: light-dark(var(--color-primary-500), var(--color-primary-200));
  }
`;

const Prose = styled.div`
  max-width: 42rem;
  margin-inline: auto;
  margin-bottom: 3rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));

  h2 {
    margin-top: 2rem;
    margin-bottom: 0.5rem;
    font-size: 1.25rem;
    color: light-dark(var(--color-grey-900), var(--color-grey-100));
  }

  p,
  ul {
    margin-bottom: 1rem;
  }

  li {
    margin-block: 0.25rem;
  }

  p a,
  li a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
  }
`;

const Card = styled(Link)`
  display: block;
  padding: 12px 16px;
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  border-radius: 12px;
  color: inherit;
  text-decoration: none;
  font-size: 0.9rem;
  transition: border-color 0.2s;

  &:hover {
    border-color: light-dark(var(--color-primary-300), var(--color-primary-600));
  }
`;

const CardTitle = styled.span`
  display: block;
  margin-bottom: 2px;
  font-size: 1rem;
  font-weight: 600;
  color: light-dark(var(--color-primary-700), var(--color-primary-300));
`;
