'use strict';
const curriculum = require('./curriculum.json');
const source = require('./workbook-nov-2026.json');
const Weeks = require('../weeks.js');

function seed(now, demo) {
  const programs = structuredClone(curriculum);
  if (demo) return { ...structuredClone(source), programs };
  const start = Weeks.windowFor(Weeks.today(now)).current;
  return { schemaVersion: 1, rosterVersion: 1, teachers: [], classes: [], rooms: [], programs,
    weeks: [{ id: 'week-' + start, start, entries: [], greetings: [] }] };
}

module.exports = { seed };
