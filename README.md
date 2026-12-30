# Return to Earth

A team game for online meetings. Crews of 2 to 10 people each see different clues, talk them through and race to land a damaged spaceship.

## Try it without setup

Open `index.html` in a browser and choose **Fly the practice mission**.

## Turn on real crews

**1. Supabase**

1. Create a new project.
2. Open the SQL Editor, paste in everything from `setup.sql` and press Run.
3. In the project's API settings, copy the Project URL and the publishable (or anon) key into `config.js`. Both are meant to be public. Never use the secret or service_role key.

**2. GitHub**

1. Create a public repository and upload every file in this folder.
2. In the repository's settings, open Pages and publish from the `main` branch, root folder.
3. GitHub shows your site's address after a minute or two.

**3. Organizer login**

1. In Supabase, under Authentication, turn off new sign-ups and set the Site URL to your site's address.
2. Under Authentication > Users, add a user with the organizer's email and a password.
3. In the SQL Editor, run this with their email: `insert into rte_organizers select id from auth.users where email = 'name@example.com';`

Repeat steps 2 and 3 for each extra organizer. Players never need an account.

Already ran `setup.sql` before? Run the new one again. It keeps your data.

## Run a session

1. Open the site, log in under **Host a race** and choose **Open a room**. Paste the link into the meeting chat.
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

- A free Supabase project pauses after a week without use. Open the dashboard and wake it the day before a session.
- Rooms, names and messages are deleted the next time someone opens a room, once they are two days old.
- Answers are worked out in the browser, so someone technical could look them up. Move that check to the server before offering prizes or selling the game.
- GitHub Pages does not allow commercial online services. Change hosts before charging for this.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Every screen and its styling |
| `app.js` | Runs the game on screen |
| `mission.js` | Story, clues, puzzles and endings |
| `art.js` | All the illustrations |
| `sound.js` | All the sound, made in code |
| `backend.js` | Talks to Supabase, or runs practice mode |
| `config.js` | Your Supabase details |
| `setup.sql` | Creates the database |
