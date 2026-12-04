/** Explains why a reply isn't from AI. Empty when it is. */
export function aiNotice({ source, access }: { source?: string; access?: string }, kind: "answer" | "estimate"): string {
  if (source !== "offline") return "";
  const why = access === "signin" ? "Sign in to use AI."
    : access === "limit" ? "Today's AI limit is reached."
    : access === "busy" ? "You've asked a lot in the last hour. Try again later."
    : access === "off" ? "AI isn't available right now."
    : "AI couldn't reply this time.";
  return `${why} This is a basic ${kind}.`;
}
