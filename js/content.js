// All copy here is written for Ember. Quotes are public-domain sayings.

export const AREAS = [
  { id: 'fitness', name: 'Fitness', color: '#ff6a3d', habits: [
    { name: 'Work out', emoji: '🏋️', schedule: { type: 'weekly', days: [], perWeek: 3 }, xp: 30 },
    { name: 'Walk 8,000 steps', emoji: '🚶', schedule: { type: 'daily', days: [] }, xp: 10 },
  ] },
  { id: 'health', name: 'Health', color: '#43d17f', habits: [
    { name: 'Drink water', emoji: '💧', schedule: { type: 'daily', days: [] }, target: 8, unit: 'glasses', xp: 10 },
    { name: 'In bed by 11', emoji: '🌙', schedule: { type: 'daily', days: [] }, xp: 10 },
  ] },
  { id: 'focus', name: 'Focus', color: '#5aa9ff', habits: [
    { name: 'One deep-work block', emoji: '🎯', schedule: { type: 'days', days: [1, 2, 3, 4, 5] }, xp: 20 },
    { name: 'No phone the first hour', emoji: '📵', schedule: { type: 'daily', days: [] }, xp: 10 },
  ] },
  { id: 'mind', name: 'Mind', color: '#b48cff', habits: [
    { name: 'Meditate 10 minutes', emoji: '🧘', schedule: { type: 'daily', days: [] }, xp: 10 },
    { name: 'Write a reflection', emoji: '✍️', schedule: { type: 'daily', days: [] }, xp: 10 },
  ] },
  { id: 'learning', name: 'Learning', color: '#f4c54e', habits: [
    { name: 'Read 20 pages', emoji: '📖', schedule: { type: 'daily', days: [] }, xp: 10 },
  ] },
  { id: 'faith', name: 'Faith', color: '#e8a8c8', habits: [
    { name: 'Pray', emoji: '🙏', schedule: { type: 'daily', days: [] }, xp: 10 },
  ] },
  { id: 'money', name: 'Money', color: '#7fd6c2', habits: [
    { name: 'Log what I spent', emoji: '💵', schedule: { type: 'daily', days: [] }, xp: 5 },
  ] },
];

export const TAG_COLORS = ['#ff6a3d', '#43d17f', '#5aa9ff', '#b48cff', '#f4c54e', '#e8a8c8', '#7fd6c2', '#c0c8cc'];
export const EMOJI = ['✅', '🏋️', '🏃', '🚶', '💧', '🥗', '🌙', '📖', '🎯', '🧘', '✍️', '🙏', '💵', '🧹', '🎸', '📵', '☀️', '🧠', '💊', '🦷'];

export const PROMPTS = [
  'What went right today, even a little?',
  'What did you put off, and what is the smallest next step on it?',
  'When did you feel most like yourself today?',
  'What drained you today? What would you change about it?',
  'Who helped you lately? Did you tell them?',
  'What are you avoiding thinking about?',
  'If tomorrow went perfectly, what would happen in the first hour?',
  'What habit is getting easier? Which one still fights you?',
  'Write down one thing you are proud of this week.',
  'What would you tell a friend who had your day?',
  'What are you grateful for right now? Name three things.',
  'Where did your time go today? Was that the plan?',
  'What is one thing you can let go of tonight?',
  'What did your body need today, and did it get it?',
];

export const AFFIRMATIONS = [
  'I keep small promises to myself.',
  'I can do hard things slowly.',
  'One good choice is enough to start again.',
  'My effort counts, even on days nobody sees it.',
  'I am becoming someone I trust.',
  'I don\'t need to feel ready to begin.',
  'I can feel the urge and still choose.',
  'Rest is part of the work.',
  'I am patient with my progress.',
  'Today I show up, and that is the win.',
  'My past is information, not a sentence.',
  'I choose discipline over drama.',
  'I can be kind to myself and still hold the line.',
  'Every rep counts.',
  'I finish what I start, one step at a time.',
];

export const QUOTES = [
  ['We suffer more often in imagination than in reality.', 'Seneca'],
  ['It is not that we have a short time to live, but that we waste a lot of it.', 'Seneca'],
  ['Waste no more time arguing what a good man should be. Be one.', 'Marcus Aurelius'],
  ['First say to yourself what you would be; and then do what you have to do.', 'Epictetus'],
  ['No man is free who is not master of himself.', 'Epictetus'],
  ['Well begun is half done.', 'Aristotle'],
  ['The journey of a thousand miles begins with a single step.', 'Lao Tzu'],
  ['He who has a why to live can bear almost any how.', 'Friedrich Nietzsche'],
  ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
  ['Fall seven times, stand up eight.', 'Japanese proverb'],
  ['The best time to plant a tree was twenty years ago. The second best time is now.', 'Proverb'],
  ['Know thyself.', 'Delphic maxim'],
  ['Little by little, a little becomes a lot.', 'Proverb'],
  ['Dwell on the beauty of life. Watch the stars, and see yourself running with them.', 'Marcus Aurelius'],
];

export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'];

export const EXERCISES = [
  ['Bench press', 'Chest'], ['Incline dumbbell press', 'Chest'], ['Push-up', 'Chest'], ['Chest fly', 'Chest'], ['Dip', 'Triceps'],
  ['Pull-up', 'Back'], ['Lat pulldown', 'Back'], ['Barbell row', 'Back'], ['Seated cable row', 'Back'], ['Deadlift', 'Back'],
  ['Overhead press', 'Shoulders'], ['Lateral raise', 'Shoulders'], ['Rear delt fly', 'Shoulders'], ['Face pull', 'Shoulders'],
  ['Barbell curl', 'Biceps'], ['Hammer curl', 'Biceps'], ['Chin-up', 'Biceps'],
  ['Triceps pushdown', 'Triceps'], ['Skull crusher', 'Triceps'], ['Close-grip bench press', 'Triceps'],
  ['Back squat', 'Quads'], ['Front squat', 'Quads'], ['Leg press', 'Quads'], ['Lunge', 'Quads'], ['Leg extension', 'Quads'],
  ['Romanian deadlift', 'Hamstrings'], ['Leg curl', 'Hamstrings'], ['Good morning', 'Hamstrings'],
  ['Hip thrust', 'Glutes'], ['Bulgarian split squat', 'Glutes'], ['Glute bridge', 'Glutes'],
  ['Standing calf raise', 'Calves'], ['Seated calf raise', 'Calves'],
  ['Plank', 'Core'], ['Hanging leg raise', 'Core'], ['Cable crunch', 'Core'], ['Ab wheel', 'Core'],
].map(([name, muscle]) => ({ name, muscle }));

export const BREATHS = [
  { id: 'box', name: 'Box breathing', note: 'Steady and calm', phases: [['Breathe in', 4], ['Hold', 4], ['Breathe out', 4], ['Hold', 4]] },
  { id: 'relax', name: '4-7-8', note: 'Wind down for sleep', phases: [['Breathe in', 4], ['Hold', 7], ['Breathe out', 8]] },
];

// Same pick all day, changes at midnight.
export const daily = (list, key) => list[[...key].reduce((a, c) => a + c.charCodeAt(0), 0) % list.length];
