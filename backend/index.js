const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, 'data.json');
const VALID_MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'];

app.use(cors());
app.use(express.json());

/**
 * Reads all workout entries from local JSON storage.
 * Initializes the file with an empty array if missing.
 */
function readWorkouts() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2), 'utf-8');
    return [];
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  if (!raw.trim()) {
    return [];
  }
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

/**
 * Persists the workout array cleanly to local JSON storage.
 */
function writeWorkouts(workouts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(workouts, null, 2) + '\n', 'utf-8');
}

/**
 * Validates and normalizes an incoming workout payload.
 */
function validateWorkoutPayload(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Request body must be a JSON object.' };
  }

  const exercise = typeof body.exercise === 'string' ? body.exercise.trim() : '';
  if (!exercise || exercise.length > 80) {
    return { error: 'Exercise name is required (max 80 characters).' };
  }

  const muscleGroup = typeof body.muscleGroup === 'string' ? body.muscleGroup.trim() : '';
  if (!VALID_MUSCLE_GROUPS.includes(muscleGroup)) {
    return {
      error: `Muscle group must be one of: ${VALID_MUSCLE_GROUPS.join(', ')}.`,
    };
  }

  const sets = Number(body.sets);
  if (!Number.isInteger(sets) || sets < 1 || sets > 50) {
    return { error: 'Sets must be an integer between 1 and 50.' };
  }

  const reps = Number(body.reps);
  if (!Number.isInteger(reps) || reps < 1 || reps > 200) {
    return { error: 'Reps must be an integer between 1 and 200.' };
  }

  const weightKg = Number(body.weightKg);
  if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 1500) {
    return { error: 'Weight (kg) must be a valid number between 0 and 1500.' };
  }

  const date = typeof body.date === 'string' ? body.date.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return { error: 'Date must be a valid YYYY-MM-DD string.' };
  }

  return {
    data: {
      id: `wp-${crypto.randomUUID().slice(0, 8)}`,
      exercise,
      muscleGroup,
      sets,
      reps,
      weightKg: Math.round(weightKg * 100) / 100,
      date,
    },
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/workouts', (_req, res) => {
  try {
    const workouts = readWorkouts();
    const sorted = [...workouts].sort((a, b) => b.date.localeCompare(a.date));
    res.json(sorted);
  } catch (err) {
    console.error('Failed to read workouts:', err);
    res.status(500).json({ error: 'Failed to load workouts.' });
  }
});

app.post('/api/workouts', (req, res) => {
  try {
    const { data, error } = validateWorkoutPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const workouts = readWorkouts();
    workouts.unshift(data);
    writeWorkouts(workouts);

    return res.status(201).json(data);
  } catch (err) {
    console.error('Failed to save workout:', err);
    return res.status(500).json({ error: 'Failed to save workout.' });
  }
});

app.delete('/api/workouts/:id', (req, res) => {
  try {
    const { id } = req.params;
    const workouts = readWorkouts();
    const index = workouts.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Workout not found.' });
    }

    const [deleted] = workouts.splice(index, 1);
    writeWorkouts(workouts);

    return res.json({ message: 'Workout deleted.', deleted });
  } catch (err) {
    console.error('Failed to delete workout:', err);
    return res.status(500).json({ error: 'Failed to delete workout.' });
  }
});

app.listen(PORT, () => {
  console.log(`FitPulse API server listening on port ${PORT}`);
});
