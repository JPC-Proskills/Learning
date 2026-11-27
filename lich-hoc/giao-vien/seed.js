/* Drafts on a new browser start with an empty current week. Import an existing backup to migrate. */
const currentMonday = PSLichWeeks.windowFor(PSLichWeeks.today()).current;
window.SEED = window.PSLichSample || {
  schemaVersion: 1, rosterVersion: 1, teachers: [], classes: [], rooms: [],
  programs: [{ id: 'TTS', name: 'Thực tập sinh', lessons: [] }],
  weeks: [{ id: 'week-' + currentMonday, start: currentMonday, entries: [], greetings: [] }]
};
