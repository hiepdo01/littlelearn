import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { PracticeClient } from "@/components/practice/PracticeClient";
import { getDb } from "@/lib/db/client";
import { skills } from "@/lib/db/schema";
import { hasQuestionGenerator } from "@/lib/practice/generators";
import { requirePageRole } from "@/lib/services/auth";

export default async function PracticePage(props: {
  params: Promise<{ skillCode: string }>;
}) {
  const student = await requirePageRole("student");
  const { skillCode } = await props.params;

  const db = getDb();
  const [skill] = await db
    .select({ code: skills.code, name: skills.name, grade: skills.grade })
    .from(skills)
    .where(and(eq(skills.code, skillCode), eq(skills.grade, student.grade)))
    .limit(1);

  if (!skill || !hasQuestionGenerator(skill.code)) {
    notFound();
  }

  return <PracticeClient skillCode={skill.code} skillName={skill.name} />;
}
