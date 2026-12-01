/**
 * The small vocabulary that connects Bytebot's task state to body language.
 *
 * The agent already knows what it is doing at every step; these states are the
 * only thing the renderer needs to turn that into posture, gesture and mouth
 * movement. Keeping the mapping here means the avatar never has to know about
 * Prisma, websockets or the task lifecycle.
 */
export type AvatarState =
  | "idle"
  | "listening"
  | "thinking"
  | "talking"
  | "acting";

/** Task lifecycle -> body language. */
export function stateFromTaskStatus(status?: string | null): AvatarState {
  switch ((status ?? "").toUpperCase()) {
    case "PENDING":
    case "RUNNING":
      return "thinking";
    case "NEEDS_HELP":
      return "listening";
    case "COMPLETED":
    case "FAILED":
    case "CANCELLED":
    default:
      return "idle";
  }
}

/**
 * A computer tool-use block means the agent is moving the mouse or typing, which
 * is the moment the body should be doing something rather than standing there.
 */
export function stateFromMessageContent(content: unknown): AvatarState | null {
  if (!Array.isArray(content)) return null;

  for (const block of content) {
    const type = (block as { type?: string } | null)?.type;
    if (!type) continue;

    if (type === "tool_use") {
      return "acting";
    }
    if (type === "text") {
      return "talking";
    }
  }

  return null;
}
