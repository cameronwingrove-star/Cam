import { DailyWeeklyTaskItem, AppState } from '../types';

export type TaskDayScope = 'standard-shift' | 'prep-sunday' | 'thursday-no-prep' | 'day-off' | 'all';

export const isWorkDay = (
  date: Date,
  appState?: Partial<Pick<AppState, 'workDayOverride' | 'dayOverrides'>>
): boolean => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  
  const specificOverride = appState?.dayOverrides?.[dateKey];
  if (specificOverride === 'work-day') return true;
  if (specificOverride === 'day-off') return false;

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (dateKey === todayKey && appState?.workDayOverride && appState.workDayOverride !== 'auto') {
    return appState.workDayOverride === 'work-day';
  }

  const day = date.getDay(); // 0=Sun, 1=Mon, ..., 4=Thu, ..., 6=Sat
  return day >= 1 && day <= 4; 
};

export const getDayType = (
  appState?: Partial<Pick<AppState, 'workDayOverride' | 'dayOverrides'>>,
  targetDate = new Date()
): 'standard-shift' | 'prep-sunday' | 'thursday-no-prep' | 'day-off' => {
  const todayIsWork = isWorkDay(targetDate, appState);
  const tomorrow = new Date(targetDate);
  tomorrow.setDate(targetDate.getDate() + 1);
  const tomorrowIsWork = isWorkDay(tomorrow, appState);

  if (todayIsWork && tomorrowIsWork) return 'standard-shift';
  if (!todayIsWork && tomorrowIsWork) return 'prep-sunday';
  if (todayIsWork && !tomorrowIsWork) return 'thursday-no-prep';
  return 'day-off';
};

export const ALL_SCHEDULED_TASKS: DailyWeeklyTaskItem[] = [
  // WORK-DAY DAILY TASKS (Mon–Thu Shift: Leave 00:30, Return ~13:00, Sleep 14:00-20:30, Wake 20:30, Dinner 21:00)
  {
    id: 'task-work-alarm',
    title: '⏰ Work-Day Wake-Up Alarm & 500ml Hydration (20:30)',
    description: 'Wake up at 20:30 (8:30 PM) after your 14:00–20:30 sleep window. Drink 500ml water before dinner prep.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '20:30',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'alarm',
    completed: false,
    isAlarmClock: true,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Work-Day Wake-Up & Sleep Transition: Give me a crisp briefing for waking up at 20:30 (8:30 PM) after my 2pm-8:30pm sleep, prior to cooking dinner at 9pm and my 00:30 AMXL shift departure.',
  },
  {
    id: 'task-work-dinner',
    title: '🍳 Cook Pre-Shift High-Protein Dinner & Pack Snacks (21:00)',
    description: 'Cook pre-shift high-protein dinner from 21:00 (9 PM) after waking up at 20:30. Ensure clean on-shift fuel snacks are packed before 00:30.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '21:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Pre-Shift Dinner & Fuel Prep: Guide my pre-shift high-protein dinner cooking starting at 21:00 (9 PM) and clean on-shift snacks packing so I avoid any impulse sugar or takeaway.',
  },
  {
    id: 'task-work-ready',
    title: '🎒 Leave for Work Departure Check (00:30 AM)',
    description: 'Leave for work at 00:30 AM. Check AMXL pass, 2.5L water bottle filled, packed shift snacks, and commute.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '00:30',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'shift-prep',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Pre-Departure Readiness Check: Run a quick pre-shift readiness check before I leave for my 00:30 AMXL shift.',
  },
  {
    id: 'task-mid-shift',
    title: '⚡ Mid-Shift Check-In: Snack, Hydration & VILPA Stairs (05:00)',
    description: 'Log your break snack (Greek yogurt/almonds/whey), water intake, and warehouse stair intervals.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '05:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'shift-prep',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Mid-Shift Check-In: Check my mid-shift energy, hydration, break fuel, and warehouse VILPA stair flights.',
  },
  {
    id: 'task-post-shift-return',
    title: '🏠 Return Home & Eat Post-Shift Recovery Meal (13:00 / 1 PM)',
    description: 'Arrive home at 1 PM after shift. Eat high-protein post-shift recovery meal (Gate 3) and prepare for 2:00 PM sleep window.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '13:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Post-Shift Arrival & Recovery Meal: Guide my post-shift meal upon returning home at 1 PM and transition to my 2:00 PM sleep window.',
  },
  {
    id: 'task-post-shift-sleep',
    title: '🛌 Post-Shift Sleep Window (14:00 - 20:30 / 2pm - 8:30pm)',
    description: 'Dedicated work-day sleep window from 2 PM to 8:30 PM to ensure 6.5 hours core rest after night shift.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '14:00',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'alarm',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Post-Shift Sleep Window Check: Optimize my room blackout and sleep environment for my 2 PM – 8:30 PM rest.',
  },
  {
    id: 'task-post-shift-exercise',
    title: '🏋️ Log Daily Exercise: Stairs Climbed & Workouts Done (12:45)',
    description: 'Record VILPA stair flights climbed today, 5-min spinal decompression, and micro-workouts.',
    cadence: 'daily',
    dayScope: 'work-day',
    dueTime: '12:45',
    dueDayLabel: 'Mon–Thu Shift',
    category: 'exercise',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Daily Exercise & Stair Log: Help me review my VILPA stair climbs, post-shift spinal decompression, and conditioning progress today.',
  },

  // DAY-OFF DAILY TASKS (Fri–Sun Days Off - Relevant Nutrition Tasks)
  {
    id: 'task-dayoff-wake',
    title: '☀️ Day-Off Morning Wake-Up & Circadian Hydration (08:30)',
    description: 'Start day off refreshed on normal circadian rhythm, drink 500ml water, and review day-off goals.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '08:30',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'daily-check',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Morning Plan: Suggest an optimal day-off schedule balancing recovery, driving practice, and clean daytime nutrition.',
  },
  {
    id: 'task-dayoff-brunch',
    title: '🥗 Day-Off Balanced Brunch & Micronutrient Meal (12:00)',
    description: 'Day-off nutrition: Enjoy a balanced daytime brunch with complex carbs, healthy fats, and fresh vegetables (independent of shift pattern).',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '12:00',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Balanced Nutrition: Suggest a clean, micronutrient-dense daytime meal supporting non-shift metabolic recovery.',
  },
  {
    id: 'task-dayoff-exercise',
    title: '🏃 Day-Off Exercise Log: Stairs Climbed & Workouts (16:00)',
    description: 'Log your day-off workouts, mobility sessions, and stair climbs in the Conditioning Hub.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '16:00',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'exercise',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Conditioning Check: Review my day-off workouts and suggest a 10-minute strength or mobility session.',
  },
  {
    id: 'task-dayoff-dinner',
    title: '🍽️ Day-Off Balanced Dinner & Meal Log (18:30)',
    description: 'Prepare a balanced home-cooked dinner and log all day-off meals & snacks for the Balanced Diet Analyzer.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '18:30',
    dueDayLabel: 'Fri–Sun Day Off',
    category: 'nutrition',
    completed: false,
    linkedTab: 'health',
    geminiActionPrompt:
      'Gemini Scheduled Action — Day-Off Balanced Diet Check: Compare my day-off meals against my shift-day nutrition balance.',
  },
  {
    id: 'task-sunday-evening-sleep',
    title: '🌙 Sunday Evening Sleep & Shift Prep (20:00)',
    description: 'Sunday evening rest and sleep preparation before leaving for the Monday 01:00 AMXL shift.',
    cadence: 'daily',
    dayScope: 'day-off',
    dueTime: '20:00',
    dueDayLabel: 'Sunday Evening',
    dueDayOfWeek: 0,
    category: 'alarm',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Sunday Evening Sleep & Shift Prep: Guide my Sunday evening wind-down and sleep prep before transitioning back to the Monday 01:00 shift.',
  },

  // UNIVERSAL DAILY TASK (All Days)
  {
    id: 'task-daily-wins',
    title: '🏆 Log Daily Wins & Vector 4/5 Daily Check-In',
    description: 'Record today’s wins, energy rating, and verify daily nutrition & conditioning checks.',
    cadence: 'daily',
    dayScope: 'all',
    dueTime: '14:30',
    dueDayLabel: 'Every Day',
    category: 'daily-check',
    completed: false,
    linkedTab: 'dashboard',
    geminiActionPrompt:
      'Gemini Scheduled Action — Daily Wins Review: Review my daily wins and give me 1 high-impact focus point for tomorrow.',
  },

  // WEEKLY SCHEDULED ACTIONS
  {
    id: 'task-weekly-deposit-isa',
    title: '🏠 Update House Deposit ISA (+£139.51 Weekly Surplus)',
    description: 'Execute Friday payday transfer to House Deposit ISA and update deposit capital tracker.',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '10:00',
    dueDayLabel: 'Every Friday',
    dueDayOfWeek: 5,
    category: 'isa-pension',
    completed: false,
    linkedTab: 'property',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly House Deposit ISA Check: Analyze my £25,000 house deposit trajectory and £3,000 Pre-Move Emergency Fund pace.',
  },
  {
    id: 'task-weekly-pension-isa',
    title: '📈 Update Pension S&S ISA Weekly Contribution (£25 / £100)',
    description: 'Verify weekly Stocks & Shares ISA contribution (£25/wk pre-house or £100/wk post-house supercharge).',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '10:30',
    dueDayLabel: 'Every Friday',
    dueDayOfWeek: 5,
    category: 'isa-pension',
    completed: false,
    linkedTab: 'finance',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly Pension S&S ISA Check: Review my S&S ISA weekly contribution and compound retirement forecast.',
  },
  {
    id: 'task-weekly-reflection',
    title: '📝 Complete Weekly 5-Pillar Reflection Report',
    description: 'Log your weekly reflection across Wealth, Physiology, Driving, Emotional Battery, and Upkeep.',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '17:30',
    dueDayLabel: 'Every Sunday',
    dueDayOfWeek: 0,
    category: 'reflection',
    completed: false,
    linkedTab: 'reflections',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly 5-Pillar Reflection: Help me synthesize my weekly reflection across wealth, health, driving, and mindset.',
  },
  {
    id: 'task-weekly-audit',
    title: '📋 Lock In Weekly Master Vector Audit',
    description: 'Verify all active stage milestones in the Audit tab and seal your weekly compliance report.',
    cadence: 'weekly',
    dayScope: 'all',
    dueTime: '18:30',
    dueDayLabel: 'Every Sunday',
    dueDayOfWeek: 0,
    category: 'audit',
    completed: false,
    linkedTab: 'audit',
    geminiActionPrompt:
      'Gemini Scheduled Action — Weekly Master Audit: Conduct a full weekly audit across my 6 life vectors and current lifecycle stage.',
  },

  // MONTHLY SCHEDULED ACTIONS
  {
    id: 'task-monthly-workplace-pension',
    title: '🏦 Monthly Update: Workplace Pension Total & S&S ISA Balance',
    description: 'Log your latest monthly Workplace Pension statement balance (5%/10% + 5% match) and S&S ISA total.',
    cadence: 'monthly',
    dayScope: 'all',
    dueTime: '10:00',
    dueDayLabel: '1st of Month',
    dueDayOfMonth: 1,
    category: 'isa-pension',
    completed: false,
    linkedTab: 'analytics',
    geminiActionPrompt:
      'Gemini Scheduled Action — Monthly Pension & ISA Statement Audit: Review my updated Workplace Pension total and S&S ISA balance towards Age 63 retirement.',
  },
];

export const getScheduledTasksForToday = (
  allTasks: DailyWeeklyTaskItem[],
  appState?: Partial<Pick<AppState, 'workDayOverride' | 'dayOverrides'>>
): DailyWeeklyTaskItem[] => {
  const dayType = getDayType(appState);
  
  return allTasks.filter((task) => {
    const hour = parseInt(task.dueTime.split(':')[0]);
    const isEveningTask = hour >= 18; // 18:30 is the first "evening" task (day-off dinner)

    // Universal tasks
    if (task.dayScope === 'all') return true;

    // Specific day-of-week checks (e.g. Weekly/Monthly tasks)
    const targetDate = new Date();
    const dayOfWeek = targetDate.getDay();
    if (task.cadence === 'weekly' && task.dueDayOfWeek !== undefined) {
      if (task.dueDayOfWeek !== dayOfWeek) return false;
    }
    if (task.cadence === 'monthly' && task.dueDayOfMonth !== undefined) {
      if (task.dueDayOfMonth !== targetDate.getDate()) return false;
    }

    // Logic for Shift vs Day Off
    if (dayType === 'standard-shift') {
      // Mon-Wed: Both shift tasks and evening prep for next day
      return task.dayScope === 'work-day';
    }

    if (dayType === 'prep-sunday') {
      // Sunday: Day-off tasks during day, work-day tasks in evening
      if (isEveningTask) {
        return task.dayScope === 'work-day' || (task.dayScope === 'day-off' && task.dueDayOfWeek === 0);
      } else {
        return task.dayScope === 'day-off';
      }
    }

    if (dayType === 'thursday-no-prep') {
      // Thursday: Shift tasks during day, day-off tasks in evening
      if (isEveningTask) {
        return task.dayScope === 'day-off';
      } else {
        return task.dayScope === 'work-day';
      }
    }

    if (dayType === 'day-off') {
      // Fri-Sat: Only day-off tasks
      return task.dayScope === 'day-off';
    }

    return false;
  }).map(task => {
    // Remove "AMXL" if it's NOT a shift-related day
    if (dayType === 'day-off' || dayType === 'thursday-no-prep') {
      return {
        ...task,
        title: task.title.replace(/AMXL/g, ''),
        description: task.description.replace(/AMXL/g, '')
      };
    }
    return task;
  });
};
