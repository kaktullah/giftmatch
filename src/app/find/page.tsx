import type { Metadata } from "next";
import { RELATIONSHIPS, type Intake } from "@/lib/intake";
import { Wizard } from "./Wizard";

export const metadata: Metadata = { title: "Find a gift · GiftMatch" };

export default async function FindPage({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const { for: who } = await searchParams;
  const relationship = (RELATIONSHIPS as readonly string[]).includes(who ?? "") ? (who as Intake["relationship"]) : undefined;
  return <Wizard initialRelationship={relationship} />;
}
