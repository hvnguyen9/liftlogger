import { PrismaClient, MuscleGroup, Equipment } from "@prisma/client";

const prisma = new PrismaClient();

type Seed = {
  slug: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  isCompound?: boolean;
};

const EXERCISES: Seed[] = [
  // Chest
  { slug: "barbell-bench-press", name: "Barbell Bench Press", muscleGroup: "CHEST", equipment: "BARBELL", isCompound: true },
  { slug: "incline-barbell-bench-press", name: "Incline Barbell Bench Press", muscleGroup: "CHEST", equipment: "BARBELL", isCompound: true },
  { slug: "dumbbell-bench-press", name: "Dumbbell Bench Press", muscleGroup: "CHEST", equipment: "DUMBBELL", isCompound: true },
  { slug: "incline-dumbbell-press", name: "Incline Dumbbell Press", muscleGroup: "CHEST", equipment: "DUMBBELL", isCompound: true },
  { slug: "dumbbell-fly", name: "Dumbbell Fly", muscleGroup: "CHEST", equipment: "DUMBBELL" },
  { slug: "cable-crossover", name: "Cable Crossover", muscleGroup: "CHEST", equipment: "CABLE" },
  { slug: "push-up", name: "Push-Up", muscleGroup: "CHEST", equipment: "BODYWEIGHT", isCompound: true },
  { slug: "chest-dip", name: "Chest Dip", muscleGroup: "CHEST", equipment: "BODYWEIGHT", isCompound: true },

  // Back
  { slug: "deadlift", name: "Deadlift", muscleGroup: "BACK", equipment: "BARBELL", isCompound: true },
  { slug: "barbell-row", name: "Barbell Row", muscleGroup: "BACK", equipment: "BARBELL", isCompound: true },
  { slug: "pendlay-row", name: "Pendlay Row", muscleGroup: "BACK", equipment: "BARBELL", isCompound: true },
  { slug: "t-bar-row", name: "T-Bar Row", muscleGroup: "BACK", equipment: "BARBELL", isCompound: true },
  { slug: "dumbbell-row", name: "One-Arm Dumbbell Row", muscleGroup: "BACK", equipment: "DUMBBELL", isCompound: true },
  { slug: "pull-up", name: "Pull-Up", muscleGroup: "BACK", equipment: "BODYWEIGHT", isCompound: true },
  { slug: "chin-up", name: "Chin-Up", muscleGroup: "BACK", equipment: "BODYWEIGHT", isCompound: true },
  { slug: "lat-pulldown", name: "Lat Pulldown", muscleGroup: "BACK", equipment: "CABLE", isCompound: true },
  { slug: "seated-cable-row", name: "Seated Cable Row", muscleGroup: "BACK", equipment: "CABLE", isCompound: true },
  { slug: "face-pull", name: "Face Pull", muscleGroup: "BACK", equipment: "CABLE" },

  // Shoulders
  { slug: "overhead-press", name: "Overhead Press", muscleGroup: "SHOULDERS", equipment: "BARBELL", isCompound: true },
  { slug: "seated-dumbbell-press", name: "Seated Dumbbell Press", muscleGroup: "SHOULDERS", equipment: "DUMBBELL", isCompound: true },
  { slug: "arnold-press", name: "Arnold Press", muscleGroup: "SHOULDERS", equipment: "DUMBBELL", isCompound: true },
  { slug: "lateral-raise", name: "Lateral Raise", muscleGroup: "SHOULDERS", equipment: "DUMBBELL" },
  { slug: "rear-delt-fly", name: "Rear Delt Fly", muscleGroup: "SHOULDERS", equipment: "DUMBBELL" },
  { slug: "cable-lateral-raise", name: "Cable Lateral Raise", muscleGroup: "SHOULDERS", equipment: "CABLE" },
  { slug: "barbell-shrug", name: "Barbell Shrug", muscleGroup: "SHOULDERS", equipment: "BARBELL" },

  // Biceps
  { slug: "barbell-curl", name: "Barbell Curl", muscleGroup: "BICEPS", equipment: "BARBELL" },
  { slug: "dumbbell-curl", name: "Dumbbell Curl", muscleGroup: "BICEPS", equipment: "DUMBBELL" },
  { slug: "hammer-curl", name: "Hammer Curl", muscleGroup: "BICEPS", equipment: "DUMBBELL" },
  { slug: "incline-dumbbell-curl", name: "Incline Dumbbell Curl", muscleGroup: "BICEPS", equipment: "DUMBBELL" },
  { slug: "preacher-curl", name: "Preacher Curl", muscleGroup: "BICEPS", equipment: "BARBELL" },
  { slug: "cable-curl", name: "Cable Curl", muscleGroup: "BICEPS", equipment: "CABLE" },

  // Triceps
  { slug: "close-grip-bench-press", name: "Close-Grip Bench Press", muscleGroup: "TRICEPS", equipment: "BARBELL", isCompound: true },
  { slug: "skull-crusher", name: "Skull Crusher", muscleGroup: "TRICEPS", equipment: "BARBELL" },
  { slug: "tricep-pushdown", name: "Tricep Pushdown", muscleGroup: "TRICEPS", equipment: "CABLE" },
  { slug: "overhead-tricep-extension", name: "Overhead Tricep Extension", muscleGroup: "TRICEPS", equipment: "DUMBBELL" },
  { slug: "tricep-dip", name: "Tricep Dip", muscleGroup: "TRICEPS", equipment: "BODYWEIGHT", isCompound: true },

  // Quads
  { slug: "back-squat", name: "Back Squat", muscleGroup: "QUADS", equipment: "BARBELL", isCompound: true },
  { slug: "front-squat", name: "Front Squat", muscleGroup: "QUADS", equipment: "BARBELL", isCompound: true },
  { slug: "leg-press", name: "Leg Press", muscleGroup: "QUADS", equipment: "MACHINE", isCompound: true },
  { slug: "hack-squat", name: "Hack Squat", muscleGroup: "QUADS", equipment: "MACHINE", isCompound: true },
  { slug: "bulgarian-split-squat", name: "Bulgarian Split Squat", muscleGroup: "QUADS", equipment: "DUMBBELL", isCompound: true },
  { slug: "walking-lunge", name: "Walking Lunge", muscleGroup: "QUADS", equipment: "DUMBBELL", isCompound: true },
  { slug: "leg-extension", name: "Leg Extension", muscleGroup: "QUADS", equipment: "MACHINE" },
  { slug: "goblet-squat", name: "Goblet Squat", muscleGroup: "QUADS", equipment: "DUMBBELL", isCompound: true },

  // Hamstrings
  { slug: "romanian-deadlift", name: "Romanian Deadlift", muscleGroup: "HAMSTRINGS", equipment: "BARBELL", isCompound: true },
  { slug: "stiff-leg-deadlift", name: "Stiff-Leg Deadlift", muscleGroup: "HAMSTRINGS", equipment: "BARBELL", isCompound: true },
  { slug: "lying-leg-curl", name: "Lying Leg Curl", muscleGroup: "HAMSTRINGS", equipment: "MACHINE" },
  { slug: "seated-leg-curl", name: "Seated Leg Curl", muscleGroup: "HAMSTRINGS", equipment: "MACHINE" },
  { slug: "good-morning", name: "Good Morning", muscleGroup: "HAMSTRINGS", equipment: "BARBELL", isCompound: true },

  // Glutes
  { slug: "hip-thrust", name: "Hip Thrust", muscleGroup: "GLUTES", equipment: "BARBELL", isCompound: true },
  { slug: "glute-bridge", name: "Glute Bridge", muscleGroup: "GLUTES", equipment: "BODYWEIGHT" },
  { slug: "cable-kickback", name: "Cable Kickback", muscleGroup: "GLUTES", equipment: "CABLE" },

  // Calves
  { slug: "standing-calf-raise", name: "Standing Calf Raise", muscleGroup: "CALVES", equipment: "MACHINE" },
  { slug: "seated-calf-raise", name: "Seated Calf Raise", muscleGroup: "CALVES", equipment: "MACHINE" },

  // Core
  { slug: "plank", name: "Plank", muscleGroup: "CORE", equipment: "BODYWEIGHT" },
  { slug: "hanging-leg-raise", name: "Hanging Leg Raise", muscleGroup: "CORE", equipment: "BODYWEIGHT" },
  { slug: "cable-crunch", name: "Cable Crunch", muscleGroup: "CORE", equipment: "CABLE" },
  { slug: "ab-wheel-rollout", name: "Ab Wheel Rollout", muscleGroup: "CORE", equipment: "OTHER" },
  { slug: "russian-twist", name: "Russian Twist", muscleGroup: "CORE", equipment: "BODYWEIGHT" },

  // Forearms
  { slug: "wrist-curl", name: "Wrist Curl", muscleGroup: "FOREARMS", equipment: "BARBELL" },
  { slug: "farmers-walk", name: "Farmer's Walk", muscleGroup: "FOREARMS", equipment: "DUMBBELL", isCompound: true },

  // Full body
  { slug: "clean-and-press", name: "Clean and Press", muscleGroup: "FULL_BODY", equipment: "BARBELL", isCompound: true },
  { slug: "kettlebell-swing", name: "Kettlebell Swing", muscleGroup: "FULL_BODY", equipment: "KETTLEBELL", isCompound: true },
  { slug: "burpee", name: "Burpee", muscleGroup: "FULL_BODY", equipment: "BODYWEIGHT", isCompound: true },
];

// ─── Workout templates ────────────────────────────────────────────────────────
// Built-in programs. Each "template" is one workout day.
// Sources: standard programs from Reddit r/Fitness wiki, StrongLifts, Starting Strength.

type TemplateSeed = {
  slug: string;
  name: string;
  description: string;
  items: { exerciseSlug: string; targetSets: number; targetReps: string }[];
};

const TEMPLATES: TemplateSeed[] = [
  {
    slug: "ppl-push",
    name: "Push Day (PPL)",
    description: "Chest, shoulders, triceps. Day 1 of a 6-day Push/Pull/Legs split.",
    items: [
      { exerciseSlug: "barbell-bench-press", targetSets: 4, targetReps: "6-8" },
      { exerciseSlug: "overhead-press", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "incline-dumbbell-press", targetSets: 3, targetReps: "8-12" },
      { exerciseSlug: "lateral-raise", targetSets: 3, targetReps: "12-15" },
      { exerciseSlug: "tricep-pushdown", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "overhead-tricep-extension", targetSets: 3, targetReps: "10-12" },
    ],
  },
  {
    slug: "ppl-pull",
    name: "Pull Day (PPL)",
    description: "Back, biceps, rear delts. Day 2 of a PPL split.",
    items: [
      { exerciseSlug: "deadlift", targetSets: 3, targetReps: "5" },
      { exerciseSlug: "pull-up", targetSets: 4, targetReps: "6-10" },
      { exerciseSlug: "barbell-row", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "seated-cable-row", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "face-pull", targetSets: 3, targetReps: "12-15" },
      { exerciseSlug: "barbell-curl", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "hammer-curl", targetSets: 3, targetReps: "10-12" },
    ],
  },
  {
    slug: "ppl-legs",
    name: "Legs Day (PPL)",
    description: "Quads, hamstrings, glutes, calves. Day 3 of a PPL split.",
    items: [
      { exerciseSlug: "back-squat", targetSets: 4, targetReps: "6-8" },
      { exerciseSlug: "romanian-deadlift", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "leg-press", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "lying-leg-curl", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "leg-extension", targetSets: 3, targetReps: "12-15" },
      { exerciseSlug: "standing-calf-raise", targetSets: 4, targetReps: "12-15" },
    ],
  },
  {
    slug: "upper-body",
    name: "Upper Body",
    description: "Full upper-body day in a 4-day Upper/Lower split.",
    items: [
      { exerciseSlug: "barbell-bench-press", targetSets: 4, targetReps: "6-8" },
      { exerciseSlug: "barbell-row", targetSets: 4, targetReps: "6-8" },
      { exerciseSlug: "overhead-press", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "lat-pulldown", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "dumbbell-curl", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "tricep-pushdown", targetSets: 3, targetReps: "10-12" },
    ],
  },
  {
    slug: "lower-body",
    name: "Lower Body",
    description: "Full lower-body day in a 4-day Upper/Lower split.",
    items: [
      { exerciseSlug: "back-squat", targetSets: 4, targetReps: "5-8" },
      { exerciseSlug: "romanian-deadlift", targetSets: 4, targetReps: "6-8" },
      { exerciseSlug: "bulgarian-split-squat", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "lying-leg-curl", targetSets: 3, targetReps: "10-12" },
      { exerciseSlug: "standing-calf-raise", targetSets: 4, targetReps: "12-15" },
      { exerciseSlug: "hanging-leg-raise", targetSets: 3, targetReps: "10-15" },
    ],
  },
  {
    slug: "starting-strength-a",
    name: "Starting Strength A",
    description: "Mark Rippetoe's beginner barbell program — day A. 3×5 across the board.",
    items: [
      { exerciseSlug: "back-squat", targetSets: 3, targetReps: "5" },
      { exerciseSlug: "barbell-bench-press", targetSets: 3, targetReps: "5" },
      { exerciseSlug: "deadlift", targetSets: 1, targetReps: "5" },
    ],
  },
  {
    slug: "starting-strength-b",
    name: "Starting Strength B",
    description: "Mark Rippetoe's beginner barbell program — day B. Alternates with A.",
    items: [
      { exerciseSlug: "back-squat", targetSets: 3, targetReps: "5" },
      { exerciseSlug: "overhead-press", targetSets: 3, targetReps: "5" },
      { exerciseSlug: "deadlift", targetSets: 1, targetReps: "5" },
    ],
  },
  {
    slug: "full-body-3x",
    name: "Full Body 3×/week",
    description: "Compound-focused full-body workout. Run 3× per week, alternate days.",
    items: [
      { exerciseSlug: "back-squat", targetSets: 3, targetReps: "5-8" },
      { exerciseSlug: "barbell-bench-press", targetSets: 3, targetReps: "5-8" },
      { exerciseSlug: "barbell-row", targetSets: 3, targetReps: "6-10" },
      { exerciseSlug: "overhead-press", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "romanian-deadlift", targetSets: 3, targetReps: "8-10" },
      { exerciseSlug: "plank", targetSets: 3, targetReps: "30-60s" },
    ],
  },
];

async function main() {
  console.log(`Seeding ${EXERCISES.length} exercises…`);
  for (const ex of EXERCISES) {
    await prisma.exercise.upsert({
      where: { slug: ex.slug },
      create: { ...ex, ownerId: null, isCompound: ex.isCompound ?? false },
      update: {
        name: ex.name,
        muscleGroup: ex.muscleGroup,
        equipment: ex.equipment,
        isCompound: ex.isCompound ?? false,
      },
    });
  }

  console.log(`Seeding ${TEMPLATES.length} workout templates…`);
  for (const tpl of TEMPLATES) {
    const existing = await prisma.workoutTemplate.findUnique({ where: { slug: tpl.slug } });
    const upserted = await prisma.workoutTemplate.upsert({
      where: { slug: tpl.slug },
      create: { slug: tpl.slug, name: tpl.name, description: tpl.description, ownerId: null },
      update: { name: tpl.name, description: tpl.description },
    });
    if (existing) {
      await prisma.templateExercise.deleteMany({ where: { templateId: upserted.id } });
    }
    for (let i = 0; i < tpl.items.length; i++) {
      const item = tpl.items[i];
      const exercise = await prisma.exercise.findUnique({ where: { slug: item.exerciseSlug } });
      if (!exercise) {
        console.warn(`  ⚠️ Missing exercise ${item.exerciseSlug} for ${tpl.slug}`);
        continue;
      }
      await prisma.templateExercise.create({
        data: {
          templateId: upserted.id,
          exerciseId: exercise.id,
          order: i,
          targetSets: item.targetSets,
          targetReps: item.targetReps,
        },
      });
    }
  }
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
