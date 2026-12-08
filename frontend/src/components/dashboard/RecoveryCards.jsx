import { useEffect, useState } from "react";
import { api } from "@/api/client";
import { toast } from "react-toastify";
import { Footprints, HeartPulse, Moon, Waves } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const hours = (s) => `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;

// dates are plain "YYYY-MM-DD", which Date parses as UTC midnight
const day = (date) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

// value/note read the DailyMetrics shape written by services/garminDailySync
const cards = [
  {
    label: "Sleep score",
    icon: Moon,
    value: (m) => m.sleep?.score,
    note: (m) => m.sleep?.totalSeconds && hours(m.sleep.totalSeconds),
  },
  {
    label: "HRV",
    icon: Waves,
    value: (m) => m.hrv?.lastNightAvg,
    note: (m) => m.hrv?.status?.toLowerCase(),
  },
  {
    label: "Resting heart rate",
    icon: HeartPulse,
    value: (m) => m.heart?.restingHR,
  },
  { label: "Steps", icon: Footprints, value: (m) => m.activity?.steps },
];

function MetricCard({ card, metrics }) {
  const days = metrics.filter((m) => card.value(m) != null);
  const [latest, ...previous] = days;
  const average = previous.length
    ? Math.round(
        previous.reduce((sum, m) => sum + card.value(m), 0) / previous.length,
      )
    : null;
  const Icon = card.icon;

  return (
    <Card className="min-w-45 flex-1">
      <CardHeader>
        <CardDescription>{card.label}</CardDescription>
        <CardAction>
          <Icon className="size-4 text-muted-foreground" />
        </CardAction>
        <CardTitle className="text-3xl font-semibold tabular-nums">
          {latest ? card.value(latest).toLocaleString() : "—"}
        </CardTitle>
      </CardHeader>
      <CardFooter className="flex-col items-start gap-1.5 text-sm">
        <div className="font-medium">
          {latest
            ? [day(latest.date), card.note?.(latest)].filter(Boolean).join(" · ")
            : "No data yet"}
        </div>
        <div className="text-muted-foreground tabular-nums">
          {average === null
            ? "Not enough history"
            : `${previous.length}-day avg ${average.toLocaleString()}`}
        </div>
      </CardFooter>
    </Card>
  );
}

export default function RecoveryCards({ refreshKey = 0 }) {
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    api
      .get("/workouts/daily?days=14")
      .then(({ data }) => setMetrics(data.metrics))
      .catch((error) => {
        setMetrics([]);
        toast.error(error.response?.data?.message ?? "Could not load metrics");
      });
  }, [refreshKey]);

  return (
    <div className="flex flex-wrap gap-4">
      {cards.map((card) =>
        metrics ? (
          <MetricCard key={card.label} card={card} metrics={metrics} />
        ) : (
          <Skeleton key={card.label} className="h-36 min-w-45 flex-1" />
        ),
      )}
    </div>
  );
}
