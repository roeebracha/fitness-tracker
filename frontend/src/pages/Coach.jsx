import CoachChat from "@/components/coach/coachChat";

export default function Coach() {
  return (
    <div className="flex h-[calc(100svh-1rem)] flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1">
        <CoachChat />
      </div>
    </div>
  );
}
