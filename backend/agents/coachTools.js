const { tool } = require("@openai/agents");
const { z } = require("zod");
const { weeklySummary, recentWorkouts, trainingVolume } = require("../data/fitnessData");

const getWeeklySummary = tool({
  name: "get_weekly_summary",
  description:
    "Returns this week's training snapshot: running distance vs the weekly goal, " +
    "active minutes, workout count and breakdown, resting heart rate, and the change vs last week. " +
    "Use it to answer 'how am I doing this week' or to judge progress toward the current goal.",
  parameters: z.object({}),
  execute: async () => weeklySummary,
});

const getRecentWorkouts = tool({
  name: "get_recent_workouts",
  description:
    "Returns the last few individual workouts, newest first, each with name, type (Run/Strength/Ride), " +
    "date, duration and a detail field (distance or sets). " +
    "Use it for questions about specific recent sessions, not for weekly or long-term totals.",
  parameters: z.object({}),
  execute: async () => recentWorkouts,
});

const getTrainingVolume = tool({
  name: "get_training_volume",
  description:
    "Returns weekly running volume for the last ~12 weeks as { week (Monday, YYYY-MM-DD), distanceKm } entries. " +
    "Use it for trends, build-up or deload patterns, and week-over-week comparisons beyond the current week.",
  parameters: z.object({}),
  execute: async () => trainingVolume,
});

module.exports = { getWeeklySummary, getRecentWorkouts, getTrainingVolume };
