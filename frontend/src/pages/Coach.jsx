import CoachChat from "@/components/coach/coachChat";

export default function Coach() {
  // Exactly the viewport minus the 4rem topbar: the page itself never
  // scrolls, so the transcript can only scroll inside its own pane and can
  // never slide underneath the sticky header.
  return (
    <div className="flex h-[calc(100svh-4rem)] min-h-0 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1">
        <CoachChat />
      </div>
    </div>
  );
}
