import { useState } from "react";
import { toast } from "react-toastify";
import { api } from "@/api/client";
import { Button } from "@/components/ui/button";
import { RefreshCcw } from "lucide-react";

// POST /workouts/sync/garmin syncs workouts *and* daily metrics,
// so onSynced lets the caller refetch both.
export default function SyncGarminButton({ onSynced }) {
  const [syncing, setSyncing] = useState(false);

  async function sync() {
    setSyncing(true);
    try {
      const { data } = await api.post("/workouts/sync/garmin");
      toast.success(
        `Synced ${data.fetched} workouts (${data.created} new) · ${data.daily.days} days of metrics`,
      );
      if (data.daily.errors?.length) {
        toast.warning(`${data.daily.errors.length} metric source(s) failed`);
      }
      onSynced?.();
    } catch (error) {
      toast.error(error.response?.data?.error ?? "Garmin sync failed");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <Button variant="outline" onClick={sync} disabled={syncing}>
      <RefreshCcw className={syncing ? "animate-spin" : ""} />
      {syncing ? "Syncing..." : "Sync Garmin"}
    </Button>
  );
}
