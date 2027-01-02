// The voices were made on ElevenLabs' free plan, which asks for their name in the title. Once they are remade on a paid plan, change this to ''.
window.VOICE_CREDIT = 'Voice: elevenlabs.io';

// Every game on the site. To add one, add an entry here and its page beside this file.
window.GAMES = [
  {
    id: 'return-to-earth',          // stored with each room, so never change it
    page: 'earth.html',
    film: 'how-earth',              // its short video, and the picture shown before it plays
    title: 'Return to Earth',
    about: 'Your ship is broken and the air is running out. Share clues, fix the damage and land before the clock beats you.',
    facts: ['2 to 200 people', '10 to 30 minutes'],
    art: () => Art.hero()
  },
  {
    id: 'last-toast',
    page: 'toast.html',
    film: 'how-toast', spoken: true, // spoken: its opening has voices too
    title: 'The Last Toast',
    about: 'Someone at the mansion party murdered the host. Compare clues, catch the liars and name the killer before midnight.',
    facts: ['2 to 200 people', '10 to 30 minutes', 'A new killer every time'],
    art: () => ToastArt.hero()
  },
  {
    id: 'sunken-city',
    page: 'city.html',
    film: 'how-city',
    title: 'Sunken City',
    about: 'Pip the baby whale is trapped in a city under the sea. Read the carvings, follow the trail and get her out before the tide turns.',
    facts: ['2 to 200 people', '10 to 30 minutes', 'New puzzles every time'],
    art: () => CityArt.hero()
  },
  {
    id: 'midnight-heist',
    page: 'heist.html',
    film: 'how-heist', spoken: true,
    title: 'The Midnight Heist',
    about: 'A stolen crown, a locked vault and guards on a pizza break. Put your clues together, break in and steal it back.',
    facts: ['2 to 200 people', '10 to 30 minutes', 'New puzzles every time'],
    art: () => HeistArt.hero()
  }
];
