// One individual hello message per day of the week (German, to match the UI).
// Indexed by JavaScript's Date#getDay(): 0 = Sunday … 6 = Saturday.

export const DAILY_GREETINGS = [
    'Hallo! Einen erholsamen Sonntag.',          // 0 – Sonntag
    'Hallo! Einen guten Start in die Woche.',    // 1 – Montag
    'Hallo! Einen schönen Dienstag.',            // 2 – Dienstag
    'Hallo! Frohe Wochenmitte – schöner Mittwoch.', // 3 – Mittwoch
    'Hallo! Einen schwungvollen Donnerstag.',    // 4 – Donnerstag
    'Hallo! Schon Freitag – fast geschafft!',    // 5 – Freitag
    'Hallo! Ein schönes Wochenende.',            // 6 – Samstag
];

/**
 * Get the hello message for a given day.
 *
 * @param {Date} [date=new Date()]  The day to pick the message for.
 * @returns {string}
 */
export function getDailyGreeting(date = new Date()) {
    return DAILY_GREETINGS[date.getDay()];
}
