/**
 * "Search all session transcripts" in the Command Center. On Paseo 0.20+ (`client.addAction`) it is an action, so
 * Settings → Shortcuts lists it and the user can give it a key; it ships with none, and its Command Center row runs
 * the action. Older Paseo keeps the plain row. No react-native here, so tests load it with a fake host.
 */
type OpenScreen = (target: { screenId: string }) => unknown;
type Cleanup = () => unknown;
type Host = {
  addCommandCenterItem(item: Record<string, unknown>): Cleanup;
  addAction?: (action: Record<string, unknown>) => Cleanup;
  addKeybinding?: unknown;
};

const ID = "search-transcripts";
const TITLE = "Search all session transcripts";
const KEYWORDS = ["transcript", "search", "text", "history", "archived", "agents", "grep", "conversation", "sessions", "recall", "past"];

export function contributeSearchCommand(client: unknown, screenId: string): () => void {
  const host = client as Host;
  const open = ({ openScreen }: { openScreen: OpenScreen }) => { openScreen({ screenId }); };
  if (typeof host.addAction === "function" && typeof host.addKeybinding === "function") {
    const removeAction = host.addAction({ id: ID, title: TITLE, icon: "TextSearch", context: "global", run: open });
    const removeItem = host.addCommandCenterItem({ id: ID, action: ID, keywords: KEYWORDS });
    // The row goes before the action it names.
    return () => { void removeItem(); void removeAction(); };
  }
  const removeItem = host.addCommandCenterItem({ id: ID, title: TITLE, icon: "TextSearch", keywords: KEYWORDS, context: "global", onSelect: open });
  return () => { void removeItem(); };
}
