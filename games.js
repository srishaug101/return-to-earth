// Every game on the site. To add one, add an entry here and its page beside this file.
window.GAMES = [
  {
    id: 'return-to-earth',          // stored with each room, so never change it
    page: 'earth.html',
    title: 'Return to Earth',
    about: 'Your ship is broken and the air is running out. Share clues, fix the damage and land before the clock beats you.',
    facts: ['2 to 80 people', '10 to 30 minutes'],
    art: () => Art.hero()
  }
];
