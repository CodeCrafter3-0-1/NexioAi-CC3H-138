import { getAssessments } from "@/actions/interview";
import { auth } from "@clerk/nextjs/server";
import InterviewWorkspace from "./_components/InterviewWorkspace";

export const dynamic = "force-dynamic";

export default async function InterviewPage() {
  let userId = null;
  try {
    const authData = await auth();
    userId = authData?.userId ?? null;
  } catch (error) {
    userId = null;
  }

  const assessments = await getAssessments();

  return (
    <InterviewWorkspace
      initialAssessments={assessments}
      isSignedIn={Boolean(userId)}
    />
  );
}
