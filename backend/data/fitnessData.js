// Temporary demo data (same numbers as the dashboard).
// Later: replace with real queries, e.g. Workout.find({ user: userId })

const weeklySummary = {
  runningDistanceKm: 35.3,
  runningGoalKm: 40,
  activeMinutes: 293,
  workouts: 5,
  breakdown: "3 runs, 1 strength, 1 ride",
  restingHeartRate: 52,
  changeVsLastWeek: {
    distance: "+12.5%",
    activeTime: "+22 min",
    workouts: "+1",
  },
};

const trainingVolume = [
  { week: "2026-07-27", distanceKm: 30.5 },
  { week: "2026-08-03", distanceKm: 33.0 },
  { week: "2026-08-10", distanceKm: 28.2 },
  { week: "2026-08-17", distanceKm: 35.4 },
  { week: "2026-08-24", distanceKm: 37.6 },
  { week: "2026-08-31", distanceKm: 34.1 },
  { week: "2026-09-07", distanceKm: 40.2 },
  { week: "2026-09-14", distanceKm: 41.5 },
  { week: "2026-09-21", distanceKm: 37.0 },
  { week: "2026-09-28", distanceKm: 45.3 },
  { week: "2026-10-05", distanceKm: 48.0 },
  { week: "2026-10-12", distanceKm: 45.9 },
];

const recentWorkouts = [
  {
    name: "Tempo run",
    type: "Run",
    date: "today",
    duration: "42 min",
    detail: "8.2 km",
  },
  {
    name: "Leg day",
    type: "Strength",
    date: "yesterday",
    duration: "55 min",
    detail: "12 sets",
  },
  {
    name: "Easy run",
    type: "Run",
    date: "Oct 16",
    duration: "35 min",
    detail: "6.1 km",
  },
  {
    name: "Road ride",
    type: "Ride",
    date: "Oct 15",
    duration: "1h 20m",
    detail: "38.4 km",
  },
];

module.exports = { weeklySummary, trainingVolume, recentWorkouts };