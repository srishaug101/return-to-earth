# Plot Together

Story games for teams on a video call: Return to Earth, The Last Toast, Sunken City and The Midnight Heist. Crews of 2 to 10 people each see different clues, talk them through and race the clock. One room holds up to 200 people.

## Try it without setup

Open `index.html` in a browser and press **Try the game** on any game.

## Turn on real crews

**1. Supabase**

1. Create a new project.
2. Open the SQL Editor, paste in everything from `setup.sql` and press Run.
3. In the project's API settings, copy the Project URL and the publishable (or anon) key into `config.js`. Both are meant to be public. Never use the secret or service_role key.

**2. GitHub**

1. Create a public repository and upload every file in this folder.
2. In the repository's settings, open Pages and publish from the `main` branch, root folder.
3. GitHub shows your site's address after a minute or two.

**3. Accounts**

1. In Supabase, under Authentication, set the Site URL to your site's address and allow new users to sign up.
2. Choose how to check emails. With **Confirm email** on, Supabase only sends to your own project team until you add an email provider (custom SMTP). With it off, new accounts work straight away but nobody proves the address is theirs.

Anyone with an account can host. Players never need one.

**4. The videos**

`how-site.mp4` plays on the front page. The other `how-` videos open from **See how it works**, and `games.js` names them.

## Add a game

1. Build its page beside `earth.html`.
2. Add an entry to `games.js`. The shelf, room codes and logins pick it up from there.

Already ran `setup.sql` before? Run the new one again. It keeps your data.

## Run a session

1. Log in on the front page, choose **Host Return to Earth**, then **Open a room**. Paste the link into the meeting chat.
2. Everyone joins that one room with just a name.
3. Pick a crew size and press **Split into crews**. Use **Move someone** or **Shuffle again** to adjust.
4. In Teams, create the same number of breakout rooms and let people choose their own room. Each person's screen says which number to join.
5. Each crew chooses a name, which marks it as ready on your dashboard.
6. Press **Start the mission**. The race shows on your screen.

If Teams has already split people up, open **Has Teams already split people up?** instead. People then tap the number of the room they are in.

People who join late go to the smallest crew. To play as well, use **Play too**, then switch between **Dashboard** and **My crew** at the top.

Each stage has 10 clues, shared out evenly: 10 people get one each, 5 get two each, 2 get five each. Crews are capped at 10. Keep crews a similar size so the race is fair.

If someone drops off the call, a crewmate presses **Dropped out** beside their name and their clues are dealt to the others.

## Good to know

- Supabase's free plan allows 200 live connections, so use a paid plan for a full room of 200. Teams allows 50 breakout rooms.
- A free Supabase project pauses after a week without use. Open the dashboard and wake it the day before a session.
- Rooms, names and messages are deleted the next time someone opens a room, once they are two days old.
- Answers are worked out in the browser, so someone technical could look them up. Move that check to the server before offering prizes or selling the game.
- GitHub Pages does not allow commercial online services. Change hosts before charging for this.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `hub.js` | The front page: accounts, room codes and the game shelf |
| `games.js` | The list of games |
| `earth.html` | Every Return to Earth screen and its styling |
| `app.js` | Runs the game on screen |
| `mission.js` | Story, clues, puzzles and endings |
| `toast.html`, `toast.js`, `case.js`, `toast-art.js` | The Last Toast: screens, puzzles, clues and artwork |
| `city.html`, `sunken.js`, `city.js`, `city-art.js` | Sunken City: screens, puzzles, clues and artwork |
| `heist.html`, `vault.js`, `heist.js`, `heist-art.js` | The Midnight Heist: screens, puzzles, clues and artwork |
| `*-sounds.js` | Recorded sounds for each game's opening |
| `how-*.mp4`, `how-*.jpg` | The videos and their pictures |
| `art.js` | All the illustrations |
| `sound.js` | Plays the recordings, and makes every other sound in code |
| `backend.js` | Talks to Supabase, or runs practice mode |
| `config.js` | Your Supabase details |
| `setup.sql` | Creates the database |
