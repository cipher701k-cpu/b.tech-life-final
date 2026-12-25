import type { MissionTaskDefinition, PlayerStats } from './types';

export const INITIAL_PLAYER_STATS: PlayerStats = {
  attendance: 60,
  cgpa: 7.4,
  stress: 15,
  stamina: 100,
  rupees: 150,
  backlogs: 0,
};

/**
 * Data-driven Four-Year B.Tech Mission Sequence.
 * To add a new mission or side-quest, simply append an object here with the next `order` number.
 */
export const MISSION_TASKS: MissionTaskDefinition[] = [
  // ================= YEAR 1: FIRST YEAR EXPERIENCE =================
  {
    id: 'enter_college',
    order: 1,
    year: 1,
    yearTitle: 'First Year',
    title: 'Enter the College',
    shortLabel: 'Arrival',
    locationLabel: 'Main Entrance Gate',
    objectiveText: 'Walk through the main gate onto campus',
    location: { x: 0, y: 0, z: 19.5 },
    interactionRadius: 4.5,
    triggerType: 'reach',
    markerColor: 0xf2a944,
    promptLabel: 'Enter Campus',
    speaker: 'Senior Volunteer',
    dialogue:
      'Welcome to engineering! Four years fly by — right after eight exams, forty practical files, and zero sleep.',
    miniTaskHeading: 'You just stepped onto campus.',
    choices: [
      {
        label: 'Walk straight in with confidence',
        feedback: 'First-day optimism: peak level.',
        statDelta: { stress: 0 },
      },
    ],
    rewardDelta: { attendance: 0 },
    completionToast: 'Year 1 · Welcome to Campus',
  },
  {
    id: 'attend_lecture',
    order: 2,
    year: 1,
    yearTitle: 'First Year',
    title: 'Attend First Lecture',
    shortLabel: 'Lecture',
    locationLabel: 'Lecture Hall · Right Road',
    objectiveText: 'Take the right road to the Lecture Hall and sit inside',
    location: { x: 48.2, y: 0, z: -11.0 },
    interactionRadius: 3.6,
    triggerType: 'interact',
    markerColor: 0xffb347,
    promptLabel: 'Press E to Attend Lecture',
    speaker: 'Prof. Sharma',
    dialogue:
      'Today we cover 92 slides on Engineering Mechanics before the tea bell rings. Take your seat.',
    miniTaskHeading: 'How do you handle your first 9 AM lecture?',
    choices: [
      {
        label: 'Sit near the middle and nod thoughtfully',
        feedback: 'Attendance marked. Zero formulas retained.',
        statDelta: { attendance: 10, stress: 10, cgpa: -0.1 },
      },
      {
        label: 'Copy every single diagram furiously',
        feedback: 'Attendance marked. Hand mildly paralyzed.',
        statDelta: { attendance: 10, stress: 18, cgpa: 0.3 },
      },
    ],
    rewardDelta: { stamina: -8 },
    completionToast: 'First Lecture Complete',
  },
  {
    id: 'submit_assignment',
    order: 3,
    year: 1,
    yearTitle: 'First Year',
    title: 'Submit Assignment',
    shortLabel: 'Assignment',
    locationLabel: 'Academic Block · Ground Floor',
    objectiveText: 'Enter the Academic Block lobby and submit your file',
    location: { x: -8.2, y: 0, z: 3.6 },
    interactionRadius: 3.0,
    triggerType: 'interact',
    markerColor: 0x3ec1d3,
    promptLabel: 'Press E to Submit Assignment',
    speaker: 'Dept. Clerk Verma',
    dialogue:
      'Your margin is crooked and the handwriting changed twice. Deadline is in two minutes.',
    miniTaskHeading: 'What do you tell the clerk?',
    choices: [
      {
        label: 'Blame the printer near the main gate',
        feedback: 'File accepted with a skeptical sigh.',
        statDelta: { stress: 12, rupees: -30, cgpa: 0.1 },
      },
      {
        label: 'Politely smile and promise better next time',
        feedback: 'Stamped and logged. Year 1 survived!',
        statDelta: { stress: 8, cgpa: 0.2 },
      },
    ],
    rewardDelta: { stamina: -10 },
    completionToast: 'Year 1 Complete · Entering Year 2',
  },

  // ================= YEAR 2: PRACTICAL LIFE =================
  {
    id: 'computer_lab',
    order: 4,
    year: 2,
    yearTitle: 'Second Year',
    title: 'Computer Laboratory',
    shortLabel: 'Lab',
    locationLabel: 'Academic Block · 2nd Floor',
    objectiveText: 'Climb the stairs to the top floor Computer Lab',
    location: { x: -8.2, y: 7.6, z: 9.0 },
    interactionRadius: 3.0,
    triggerType: 'interact',
    markerColor: 0x4ecdc4,
    promptLabel: 'Press E to Run Practical Code',
    speaker: 'Lab Assistant',
    dialogue:
      'This PC still runs Windows XP and the compiler hates semicolons. Good luck getting output before viva.',
    miniTaskHeading: 'Your code fails to compile on line 4.',
    choices: [
      {
        label: 'Add a random semicolon and hit Run again',
        feedback: 'It somehow printed the right answer. Signed!',
        statDelta: { stress: 16, cgpa: 0.2 },
      },
      {
        label: 'Quietly show the screenshot from a friend’s screen',
        feedback: 'Risky tactic. Lab record approved anyway.',
        statDelta: { stress: 20, cgpa: -0.2, backlogs: 1 },
      },
    ],
    rewardDelta: { attendance: 6, stamina: -10 },
    completionToast: 'Computer Lab Practical Signed',
  },
  {
    id: 'seminar_hall',
    order: 5,
    year: 2,
    yearTitle: 'Second Year',
    title: 'Attend Seminar',
    shortLabel: 'Seminar',
    locationLabel: 'Academic Block · 1st Floor',
    objectiveText: 'Head down one flight to the 1st Floor Seminar Hall',
    location: { x: -8.2, y: 3.8, z: 4.5 },
    interactionRadius: 3.0,
    triggerType: 'interact',
    markerColor: 0xd9822b,
    promptLabel: 'Press E to Join Seminar',
    speaker: 'Guest Speaker',
    dialogue:
      'In conclusion, AI, blockchain, and cloud synergy will transform your resume. Any questions?',
    miniTaskHeading: 'Your department head asks for one question.',
    choices: [
      {
        label: 'Ask “Will this be on the semester exam?”',
        feedback: 'The entire room erupts in quiet panic. Credit earned.',
        statDelta: { attendance: 8, stress: 10 },
      },
      {
        label: 'Compliment the slide font and sit down',
        feedback: 'Guest speaker beamed. Year 2 complete!',
        statDelta: { attendance: 8, cgpa: 0.2, stress: 6 },
      },
    ],
    rewardDelta: { stamina: -8 },
    completionToast: 'Year 2 Complete · Entering Year 3',
  },

  // ================= YEAR 3: ENGINEERING PRESSURE =================
  {
    id: 'year3_exams',
    order: 6,
    year: 3,
    yearTitle: 'Third Year',
    title: 'Exam & Record Rush',
    shortLabel: 'Exams',
    locationLabel: 'Academic Block · Smart Class (2nd Floor)',
    objectiveText: 'Climb back up to the 2nd Floor Smart Classroom for exams',
    location: { x: -8.2, y: 7.6, z: 2.2 },
    interactionRadius: 3.2,
    triggerType: 'interact',
    markerColor: 0xf46036,
    promptLabel: 'Press E to Sit Mid-Sem Exam',
    speaker: 'Invigilator',
    dialogue:
      'Three assignments, two backlogs, one night of revision, and six cups of cutting chai. Begin writing.',
    miniTaskHeading: 'Time is almost up. Final 10-mark question!',
    choices: [
      {
        label: 'Write neat headings and draw a giant flowchart',
        feedback: 'Examiners love flowcharts. Somehow cleared!',
        statDelta: { stress: 22, cgpa: -0.3, backlogs: 1 },
      },
      {
        label: 'Fill two pages using sheer confidence and arrows',
        feedback: 'Survived Year 3 on pure caffeine and momentum.',
        statDelta: { stress: 18, cgpa: 0.1 },
      },
    ],
    rewardDelta: { attendance: 4, stamina: -12 },
    completionToast: 'Year 3 Complete · Final Year Ahead',
  },

  // ================= YEAR 4: FINAL YEAR =================
  {
    id: 'final_viva',
    order: 7,
    year: 4,
    yearTitle: 'Final Year',
    title: 'Final-Year Project Viva',
    shortLabel: 'Viva',
    locationLabel: 'Lecture Hall · Front Podium',
    objectiveText: 'Walk to the Lecture Hall podium for your final viva',
    location: { x: 54.0, y: 0, z: -11.0 },
    interactionRadius: 3.4,
    triggerType: 'interact',
    markerColor: 0xe63946,
    promptLabel: 'Press E to Present Final Project',
    speaker: 'External Examiner',
    dialogue:
      'So your final-year project is a smart attendance website that stopped working when you turned off localhost?',
    miniTaskHeading: 'One last defense before graduation.',
    choices: [
      {
        label: 'Say “Sir, it is a live proof of concept for scalability”',
        feedback: 'The panel exchanges a long silence. Degree granted.',
        statDelta: { stress: 20, cgpa: -0.5, backlogs: 1 },
      },
      {
        label: 'Blame the campus Wi-Fi and smile proudly',
        feedback: 'Everyone nods sympathetically. You graduated!',
        statDelta: { stress: 14, cgpa: -0.2 },
      },
    ],
    rewardDelta: { attendance: 5 },
    completionToast: 'Graduation Complete!',
  },
];
