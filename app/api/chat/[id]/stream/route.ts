import { createModelCallToUIChunkTransform } from "@ai-sdk/workflow";
import { createUIMessageStreamResponse } from "ai";
import { getRun } from "workflow/api";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const startIndexParam = new URL(request.url).searchParams.get("startIndex");
  const startIndex = startIndexParam
    ? Number.parseInt(startIndexParam, 10)
    : undefined;

  const run = getRun(id);
  const source = run.getReadable({
    startIndex: Number.isNaN(startIndex) ? undefined : startIndex,
  });
  const tailIndex = await source.getTailIndex();

  return createUIMessageStreamResponse({
    stream: source.pipeThrough(createModelCallToUIChunkTransform()),
    headers: {
      "x-workflow-run-id": id,
      "x-workflow-stream-tail-index": String(tailIndex),
    },
  });
}
