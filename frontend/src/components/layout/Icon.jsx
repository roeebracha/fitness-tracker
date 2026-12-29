import { BarChart2, Dumbbell, History, Home, Sparkles, TrendingUp } from "lucide-react";

const ICONS = {
  home: Home,
  insights: BarChart2,
  muscle: Dumbbell,
  history: History,
  stats: TrendingUp,
  coach: Sparkles,
};

export default function Icon({ name, ...props }) {
  const Component = ICONS[name];
  return Component ? <Component {...props} /> : null;
}
