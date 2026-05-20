-- AlterTable
ALTER TABLE "WorkoutSession" ADD COLUMN     "completedExerciseIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
