export interface WorkoutStepInstruction {
  stepNumber: number;
  title: string;
  durationSeconds?: number;
  reps?: string;
  instruction: string;
  beginnerTip: string;
  targetFocus: string;
  breathingCue: string;
}

export interface WorkoutProtocol {
  id: string;
  name: string;
  category: 'decompression' | 'vilpa' | 'strength' | 'cardio' | 'mobility';
  gateKey?: 'v5_decomp' | 'v5_vilpa' | 'v5_micro';
  durationMinutes: number;
  calories: number;
  difficulty: 'Beginner / Anyone' | 'Gentle Recovery' | 'Shift Stamina';
  summary: string;
  benefits: string[];
  equipmentNeeded: string;
  steps: WorkoutStepInstruction[];
}

export const WORKOUT_PROTOCOLS: Record<string, WorkoutProtocol> = {
  'v5-decomp': {
    id: 'v5-decomp',
    name: '5-Min Post-Shift Spinal Decompression & Lumbar Reset',
    category: 'decompression',
    gateKey: 'v5_decomp',
    durationMinutes: 5,
    calories: 25,
    difficulty: 'Gentle Recovery',
    summary:
      'Zero-strain gentle spinal stretches specifically engineered to decompress vertebrae, release lower back tension, and relax muscles after standing and heavy lifting.',
    benefits: [
      'Decompresses lumbar discs after hours of warehouse standing',
      'Releases tight glutes, hip flexors, and hamstrings',
      'Lowers cortisol and transitions nervous system into restorative sleep mode',
    ],
    equipmentNeeded: 'None (Floor mat, carpet, or sturdy chair)',
    steps: [
      {
        stepNumber: 1,
        title: 'Gentle Cat-Cow or Seated Lumbar Wave',
        durationSeconds: 60,
        reps: '8 to 10 slow reps',
        instruction:
          'On all fours (hands under shoulders, knees under hips) or seated upright in a chair: Slowly arch your back looking gently up (inhale), then round your spine tucking your chin to your chest (exhale).',
        beginnerTip:
          'Chair Modification: If getting down onto the floor is uncomfortable, sit in a sturdy chair, place hands on your knees, and arch and round your back gently.',
        targetFocus: 'Thoracic & lumbar spine mobility',
        breathingCue: 'Inhale as your chest opens; exhale deeply as your back rounds.',
      },
      {
        stepNumber: 2,
        title: 'Child’s Pose or Doorframe Spinal Hang',
        durationSeconds: 75,
        instruction:
          'Kneel on the floor, push your hips back toward your heels, and reach your arms forward on the floor. Let your forehead rest gently down and feel your entire spine lengthen.',
        beginnerTip:
          'Standing Modification: Stand in a doorway, grab the doorframe at chest height, push your hips back, and let your spine stretch like a gentle hammock.',
        targetFocus: 'Lower back, lats, and shoulder release',
        breathingCue: 'Deep belly breaths — with every exhale, allow your back to sink deeper into the stretch.',
      },
      {
        stepNumber: 3,
        title: 'Supine Knee-to-Chest or Seated Hamstring Fold',
        durationSeconds: 90,
        instruction:
          'Lie on your back and gently draw one knee toward your chest with both hands. Hold for 35 seconds, then switch to the other leg. Feel the gentle relief in your lower back and hip.',
        beginnerTip:
          'Chair Option: Sit at the front of a chair, extend one leg straight with heel on the floor, and gently lean forward with a flat back until a light stretch is felt in the back of your leg.',
        targetFocus: 'Glutes, hips, and sciatic path release',
        breathingCue: 'Breathe smoothly; do not hold your breath.',
      },
      {
        stepNumber: 4,
        title: 'Supine Spinal Twist & Diaphragmatic Breath Out',
        durationSeconds: 75,
        instruction:
          'Lie flat on your back with arms extended out. Gently let both knees fall to the right side while turning your head slightly left. Relax for 35 seconds, then switch sides.',
        beginnerTip:
          'Place a pillow under your knees if they don’t comfortably reach the floor.',
        targetFocus: 'Mid-spine rotation and nervous system down-regulation',
        breathingCue: 'Slow 4-second inhale through nose, 6-second slow exhale through mouth.',
      },
    ],
  },

  'v5-vilpa': {
    id: 'v5-vilpa',
    name: 'Warehouse VILPA Stair Intervals & Climbing Protocol',
    category: 'vilpa',
    gateKey: 'v5_vilpa',
    durationMinutes: 4,
    calories: 50,
    difficulty: 'Shift Stamina',
    summary:
      'VILPA (Vigorous Intermittent Lifestyle Physical Activity) stair climbing. Boosts cardiovascular longevity and leg strength without needing gym equipment.',
    benefits: [
      'Builds quad, calf, and glute stamina for shift work',
      'High-efficiency cardiovascular stimulus in just 3-4 minutes',
      'Protects knee joints by emphasizing whole-foot contact',
    ],
    equipmentNeeded: 'Any standard staircase or warehouse industrial steps',
    steps: [
      {
        stepNumber: 1,
        title: 'Postural Setup & Foot Alignment',
        durationSeconds: 30,
        instruction:
          'Stand at the base of the staircase. Roll your shoulders back and keep your chest upright. Keep one hand close to the handrail for safety.',
        beginnerTip:
          'Ensure your entire foot lands flat on each step — do not climb only on your toes, which strains the calves.',
        targetFocus: 'Joint stability and climbing posture',
        breathingCue: 'Breathe evenly through your nose to establish rhythm.',
      },
      {
        stepNumber: 2,
        title: 'Brisk Flight Climb (Flights 1 & 2)',
        durationSeconds: 75,
        reps: '2 flights (approx. 24-30 steps)',
        instruction:
          'Ascend the stairs at a steady, purposeful pace. Push through the heel and mid-foot of each leg to engage your glutes. Reach the top of the flight.',
        beginnerTip:
          'Take one step at a time at whatever speed feels natural. You do not need to run — brisk purposeful walking is 100% effective.',
        targetFocus: 'Quadriceps, hamstrings, and cardiovascular pulse',
        breathingCue: 'Exhale as you push up onto each new step.',
      },
      {
        stepNumber: 3,
        title: 'Controlled Recovery Descent',
        durationSeconds: 60,
        instruction:
          'Walk down the stairs slowly and deliberately using the handrail. The descent is your active recovery window: allow your heart rate to settle.',
        beginnerTip:
          'Keep your knees slightly soft (never lock them out) as you step down.',
        targetFocus: 'Eccentric quad control and active heart rate recovery',
        breathingCue: 'Slow, deep breaths to catch your breath.',
      },
      {
        stepNumber: 4,
        title: 'Ascending Flight 3 & 4 (Final Effort)',
        durationSeconds: 75,
        reps: '2 flights (approx. 24-30 steps)',
        instruction:
          'Climb your final 2 flights of stairs with upright posture and strong knee drive. Reach the landing and celebrate the completion of today’s VILPA gate!',
        beginnerTip:
          'If fatigued after flight 2, slow down the pace or take a 15-second breather before finishing.',
        targetFocus: 'Cardiorespiratory endurance and mental resilience',
        breathingCue: 'Keep breathing continuous and steady.',
      },
    ],
  },

  'v5-micro': {
    id: 'v5-micro',
    name: 'Full-Body Accessible Micro-Workout & Core Resilience',
    category: 'strength',
    gateKey: 'v5_micro',
    durationMinutes: 5,
    calories: 45,
    difficulty: 'Beginner / Anyone',
    summary:
      'A low-friction, multi-joint micro-workout suitable for anyone regardless of current strength. Includes wall, chair, and floor scalable options.',
    benefits: [
      'Strengthens upper body pushing and core bracing',
      'Enhances hip and knee mobility for safe heavy lifting',
      'Takes only 5 minutes with zero gym equipment required',
    ],
    equipmentNeeded: 'A sturdy wall or door, plus a chair if desired',
    steps: [
      {
        stepNumber: 1,
        title: 'Accessible Pushups (Wall, Counter, or Floor)',
        durationSeconds: 75,
        reps: '10 to 15 reps',
        instruction:
          'Stand 2 feet away from a wall (or countertop). Place hands shoulder-width apart flat on the surface. Lower your chest until your elbows bend to 45-90 degrees, then push smoothly back to start.',
        beginnerTip:
          'The closer your feet are to the wall, the easier it is! If wall pushups are easy, move to a kitchen counter or knee pushups on the floor.',
        targetFocus: 'Chest, front shoulders, and triceps',
        breathingCue: 'Inhale as you lower down; exhale as you push away from the surface.',
      },
      {
        stepNumber: 2,
        title: 'Chair-Assisted Squats or Sit-to-Stands',
        durationSeconds: 75,
        reps: '12 to 15 reps',
        instruction:
          'Stand in front of a chair with feet shoulder-width apart. Push your hips back and bend your knees as if sitting down into the chair. Tap the seat lightly, then push through your heels to stand tall.',
        beginnerTip:
          'Sit all the way down on the chair for 1 second between reps if needed! This safely builds leg strength for anyone.',
        targetFocus: 'Quadriceps, glutes, and hips',
        breathingCue: 'Inhale on the way down; exhale as you stand up.',
      },
      {
        stepNumber: 3,
        title: 'Calf & Ankle Resilience Raises',
        durationSeconds: 60,
        reps: '15 to 20 reps',
        instruction:
          'Stand tall with hands lightly resting on a wall or chair back for balance. Rise up onto your tiptoes as high as comfortable, hold for 1 second, then lower down smoothly.',
        beginnerTip:
          'Great for protecting against plantarfaciitis and calf cramps during long 10-hour warehouse shifts.',
        targetFocus: 'Gastrocnemius, soleus, and ankle stability',
        breathingCue: 'Exhale on the rise; inhale on the descent.',
      },
      {
        stepNumber: 4,
        title: 'Standing or Incline Core Plank & Vacuum',
        durationSeconds: 60,
        reps: '2 holds of 20 seconds',
        instruction:
          'Place forearms flat on a table, kitchen counter, or wall. Step feet back so your body forms a straight line from heels to head. Gently pull your navel inward toward your spine and hold steady.',
        beginnerTip:
          'Do not hold your breath. If back aches, walk your feet closer to the counter to reduce the angle.',
        targetFocus: 'Transverse abdominis and spinal stability',
        breathingCue: 'Breathe shallowly into your chest while keeping stomach lightly drawn in.',
      },
    ],
  },

  'pushups-preset': {
    id: 'pushups-preset',
    name: '3x15 Wall, Incline, or Floor Pushups',
    category: 'strength',
    durationMinutes: 5,
    calories: 45,
    difficulty: 'Beginner / Anyone',
    summary:
      'Upper-body strengthening designed for anyone. Easily scaled from wall pushups (zero strength needed) to incline and floor pushups.',
    benefits: [
      'Chest, shoulder, and arm strength',
      'Strengthens rotator cuffs and joint resilience',
      'Improves pushing stamina for heavy parcel handling',
    ],
    equipmentNeeded: 'Wall, sturdy desk, or floor',
    steps: [
      {
        stepNumber: 1,
        title: 'Level Selection: Wall, Counter, or Floor',
        durationSeconds: 30,
        instruction:
          'Choose your comfortable surface: Level 1 = Wall (easiest for anyone). Level 2 = Kitchen counter or table. Level 3 = Knees on floor. Level 4 = Standard floor pushup.',
        beginnerTip:
          'Start on the wall! Form and comfort come first.',
        targetFocus: 'Joint alignment and hand placement',
        breathingCue: 'Normal relaxed breathing.',
      },
      {
        stepNumber: 2,
        title: 'Set 1: Controlled 10-15 Reps',
        durationSeconds: 60,
        reps: '10 to 15 reps',
        instruction:
          'Hands slightly wider than shoulder width. Lower your chest smoothly toward the surface with elbows pointing at 45 degrees, then press back up.',
        beginnerTip:
          'Keep your neck relaxed. Look slightly ahead, not down at your feet.',
        targetFocus: 'Pectorals and triceps engagement',
        breathingCue: 'Inhale lowering; exhale pressing.',
      },
      {
        stepNumber: 3,
        title: 'Rest & Arm Shakeout',
        durationSeconds: 45,
        instruction:
          'Stand relaxed, shake out your arms and roll your shoulders backwards in gentle circles.',
        beginnerTip: 'Take a sip of water.',
        targetFocus: 'Muscular recovery',
        breathingCue: 'Slow deep breathing.',
      },
      {
        stepNumber: 4,
        title: 'Set 2: Controlled 10-15 Reps',
        durationSeconds: 60,
        reps: '10 to 15 reps',
        instruction:
          'Repeat the pushing movement smoothly. Focus on full range of motion that feels good on your joints.',
        beginnerTip: 'Step closer to the wall if your arms feel tired.',
        targetFocus: 'Muscular endurance',
        breathingCue: 'Exhale with each press.',
      },
    ],
  },

  'squats-preset': {
    id: 'squats-preset',
    name: '3x20 Bodyweight & Chair Squats',
    category: 'strength',
    durationMinutes: 6,
    calories: 55,
    difficulty: 'Beginner / Anyone',
    summary:
      'Lower-body power and knee protection for warehouse walking stamina and lifting stability.',
    benefits: [
      'Strengthens quadriceps, glutes, and hips',
      'Protects knee tendons through controlled range of motion',
      'Reinforces safe lifting mechanics from the floor',
    ],
    equipmentNeeded: 'Sturdy chair or sofa (optional for beginners)',
    steps: [
      {
        stepNumber: 1,
        title: 'Stance Calibration & Balance',
        durationSeconds: 30,
        instruction:
          'Position feet shoulder-width apart, toes pointing slightly outward (about 15 degrees). Place hands in front of your chest or hold a chair back for balance.',
        beginnerTip: 'Have a chair behind you so you feel 100% safe sitting back.',
        targetFocus: 'Hip and ankle alignment',
        breathingCue: 'Deep breath into belly.',
      },
      {
        stepNumber: 2,
        title: 'Set 1: 12-15 Controlled Squats',
        durationSeconds: 60,
        reps: '12 to 15 reps',
        instruction:
          'Push hips back and bend knees until thighs are roughly parallel to floor (or tap chair). Press through heels to stand straight up.',
        beginnerTip: 'Keep your chest tall — imagine reading a logo on your shirt in the mirror.',
        targetFocus: 'Quads and glutes',
        breathingCue: 'Inhale going down; exhale standing up.',
      },
      {
        stepNumber: 3,
        title: 'Rest & Quad Shakeout',
        durationSeconds: 45,
        instruction: 'Shake your legs out and take a gentle stroll around the room.',
        beginnerTip: 'Gentle leg swings to keep hips warm.',
        targetFocus: 'Active rest',
        breathingCue: 'Relaxed rhythmic breathing.',
      },
      {
        stepNumber: 4,
        title: 'Set 2: 12-15 Squats + Calf Raise Finisher',
        durationSeconds: 60,
        reps: '12 to 15 reps',
        instruction:
          'Perform another set of controlled squats. On the final 5 reps, rise onto your tiptoes at the top of each stand for calf activation.',
        beginnerTip: 'Hold onto the chair back during calf raises if you feel wobbly.',
        targetFocus: 'Full leg chain and calf resilience',
        breathingCue: 'Strong exhale on the ascent.',
      },
    ],
  },

  'walk-preset': {
    id: 'walk-preset',
    name: '10-Min Brisk Post-Shift Recovery Walk',
    category: 'cardio',
    durationMinutes: 10,
    calories: 60,
    difficulty: 'Gentle Recovery',
    summary:
      'A low-impact recovery walk to flush lactic acid from legs, mobilize hips, and de-stress after your shift.',
    benefits: [
      'Flushes accumulated fatigue from shift standing',
      'Gentle aerobic conditioning without joint impact',
      'Clears head and promotes evening relaxation',
    ],
    equipmentNeeded: 'Comfortable walking shoes',
    steps: [
      {
        stepNumber: 1,
        title: 'Gentle Pacing & Natural Arm Swing (Minutes 1-3)',
        durationSeconds: 180,
        instruction:
          'Begin walking at an easy, relaxing pace. Let your arms swing naturally by your sides. Keep eyes forward on the horizon.',
        beginnerTip: 'Can be done outdoors or walking comfortably indoors / marching in place.',
        targetFocus: 'Gentle circulation and joint lubrication',
        breathingCue: 'Inhale for 3 steps, exhale for 3 steps.',
      },
      {
        stepNumber: 2,
        title: 'Brisk Cadence & Posture Lift (Minutes 4-7)',
        durationSeconds: 240,
        instruction:
          'Pick up the pace slightly to a brisk walk where your breathing increases but you can still easily speak in full sentences.',
        beginnerTip: 'Land gently on your heel and roll smoothly onto your toes.',
        targetFocus: 'Aerobic heart rate stimulus',
        breathingCue: 'Steady, deep rhythmic breathing.',
      },
      {
        stepNumber: 3,
        title: 'Cool Down & Standing Calf Stretch (Minutes 8-10)',
        durationSeconds: 180,
        instruction:
          'Slow your walk to a gentle stroll. Pause for 30 seconds per leg to stretch your calves against a wall or curb.',
        beginnerTip: 'Keep back heel flat on the floor to feel the calf stretch.',
        targetFocus: 'Heart rate deceleration and lower leg lengthening',
        breathingCue: 'Slow deep exhales.',
      },
    ],
  },
};
