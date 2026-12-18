import { equal, open } from "@/modules/store";
import { jobs, seed, run } from "@/modules/model";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ job: string }> },
) {
  const { job } = await params;
  if (
    !process.env.CRON_SECRET ||
    !equal(
      req.headers.get("authorization") || "",
      "Bearer " + process.env.CRON_SECRET,
    )
  )
    return new Response(null, { status: 401 });
  if (!jobs.includes(job)) return new Response(null, { status: 404 });
  const { state, save } = await open(seed);
  const changed = run(state, job);
  if (changed) await save();
  return Response.json({ changed });
}
