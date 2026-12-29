const { tool } = require("@openai/agents");
const { z } = require("zod");
const {
  weeklySummary,
  recentWorkouts,
  trainingVolume,
} = require("../data/fitnessData");
const DailyMetrics = require("../models/DailyMetrics");
const Memory = require("../models/Memory")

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

const getRecoveryData = tool({
  name: "get_recovery_data",
  description:
    "get the users recovery data from their watch: sleep, HRV, resting heart rate and steps",
  parameters: z.object({
    days: z
      .number()
      .int()
      .min(1)
      .max(14)
      .describe("How many recent days to return"),
  }),
  execute: async ({ days }, runContext) => {
    const userId = runContext.context.user?._id;

    if (!userId) {
      throw new Error("unauthorized: User not authenticated");
    }

    return DailyMetrics.find({
      user: userId,
      date: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) },
    })
      .select("date sleep hrv heart activity -_id")
      .sort({ date: -1 })
      .limit(days)
      .lean();
  },
});

const rememberFact = tool({
  name: "remember_fact",
  description:
    "Save a single durable fact about the user to long-term memory, so it is available in future " +
    "conversations. Call this ONLY for information that stays true beyond today and that would change " +
    "how you coach them: goals and target races, injuries and physical limitations, training " +
    "preferences and constraints (schedule, equipment, disliked exercises), and stable personal " +
    "context. " +
    "Do NOT save: day-to-day numbers already available from the other tools (workouts, sleep, HRV, " +
    "volume), passing moods, one-off questions, anything the user said hypothetically, or anything " +
    "you inferred rather than were told. " +
    "Write the fact in third person, self-contained and specific, with no relative dates " +
    "(use 'a marathon in May 2027', not 'a marathon in 5 months'). One fact per call - call the tool " +
    "several times if the user shared several things. Do not announce that you are saving it.",
  parameters: z.object({
    fact: z
      .string()
      .max(300)
      .describe(
        "The fact to remember, phrased as a short self-contained sentence in third person, " +
          "e.g. 'Is training for the Tel Aviv half marathon in February 2027.'"
      ),
    category: z
      .enum(["goal", "injury", "preference", "other"])
      .describe(
        "goal = targets and races; injury = injuries, pain or physical limitations; " +
          "preference = how they like or need to train; other = anything else durable."
      ),
  }),
  execute: async ({ fact, category }, runContext) => {
    const userId = runContext.context.user?._id;

    if (!userId) {
      throw new Error("unauthorized: User not authenticated");
    }

    const trimmed = fact.trim();

    const existing = await Memory.findOne({
      user: userId,
      fact: new RegExp(`^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
    }).lean();

    if (existing) {
      return { saved: false, reason: "already remembered", fact: existing.fact };
    }

    const memory = await Memory.create({
      user: userId,
      fact: trimmed,
      category,
    });

    return { saved: true, id: memory._id, fact: memory.fact, category: memory.category };
  },
});

const coachTools = [
  getWeeklySummary,
  getRecentWorkouts,
  getTrainingVolume,
  getRecoveryData,
  rememberFact,
];

module.exports = { coachTools };
