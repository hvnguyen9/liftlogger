-- Remove body-weight and calorie tracking (feature retired 2026-07-18)
DROP TABLE IF EXISTS "BodyMetric";
DROP TABLE IF EXISTS "CalorieEntry";

-- Drop TDEE profile columns from UserPreferences
ALTER TABLE "UserPreferences"
  DROP COLUMN IF EXISTS "sex",
  DROP COLUMN IF EXISTS "birthYear",
  DROP COLUMN IF EXISTS "heightCm",
  DROP COLUMN IF EXISTS "activityLevel",
  DROP COLUMN IF EXISTS "dailyCalorieGoal";
