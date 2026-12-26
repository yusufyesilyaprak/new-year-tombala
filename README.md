# New Year Tombala

A real-time multiplayer version of Turkish Tombala, the bingo game Turkish families play on New Year's Eve. One person opens a room, sends a single invite link, and up to 35 people play together in the browser.

I built it to play with about 30 friends on New Year's Eve. The interface is in Turkish.

![Game screen](docs/game.jpg)

## Features

- Join with a link or a room code, no account needed
- The host draws numbers by hand or automatically every 3, 4 or 5 seconds, and also plays with their own card
- Three prizes per round: first çinko (one full row), second çinko (two rows) and tombala (the whole card)
- The server checks every mark and every claim, so nobody can win with a number that was not drawn
- Live ranking and a warning when players are one number away from a prize
- Refreshing the page or losing the connection does not lose your seat
- Leave a room at any time. If the host leaves or stays offline for a minute, another player becomes the host
- Works on phones and on desktop
- Test bots to fill a room and try the game alone

<img src="docs/home.jpg" alt="Home screen" width="640"> <img src="docs/phone.jpg" alt="Game on a phone" width="180">

## Tech

- **Server:** Node.js, Express, Socket.IO
- **Client:** React, Vite, Tailwind CSS

Rooms are kept in memory. There is no database, and all rooms are gone when the server stops.

## Run it

You need Node.js 22 or newer.

```bash
npm run install-all
npm run build
npm start
```

Then open http://localhost:3000.

For development with live reload, run `npm run dev` and open http://localhost:5173.

## Play with friends

While the server is running, open a second terminal:

```bash
npx cloudflared tunnel --url http://localhost:3000
```

Open the `trycloudflare.com` address it prints, create a room and share the invite link from the top bar.

## Deploy

[`render.yaml`](render.yaml) deploys the game to a free [Render](https://render.com) web service. In the Render dashboard choose **New > Blueprint** and pick this repository.

The free service sleeps after 15 minutes without players, and the first visit after that takes about a minute to load. Rooms are lost when it sleeps or restarts.

## Tests

```bash
npm test
```

The tests cover card generation, prize rules, and the socket connection, including attempts to take another player's seat.

## Background music

The repository has no music. To add your own, put a file at `client/public/media/bgm.mp3` and build again. The music controls appear only when that file exists.

## Project structure

```
server/
  index.js           HTTP server and socket events
  gameRoom.js        Room state, drawing, claims and bots
  cardGenerator.js   Creates valid 3x9 cards
  test/
client/src/
  pages/             Home and game screens
  components/        Card, number board, player list and host controls
  utils/             Sound effects and music
```
