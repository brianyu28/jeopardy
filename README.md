# Jeopardy Player

Play custom Jeopardy games in the browser. Make a game in the built-in editor, or download the
[configuration file](public/sample_game.json), fill in your clues, and upload it.

Games made in the editor are saved in the browser's local storage, and so is the game in
progress, so refreshing the page mid-game picks up where you left off. Any game can be downloaded
as a `game.json` file in the format below.

Add `?game=sample` to the URL to start a built-in game right away (see `PRELOADED_GAMES` in
`src/components/App.tsx`).

## Development

Requires Node 22.12 or later.

```bash
npm install
npm run dev      # start a local dev server
npm test         # run the tests
npm run lint     # check code with ESLint
npm run build    # type-check and build the static site into dist/
```

## `game.json` specification

`game.json` must have the following keys.

- A `game` key that contains an object with:
  - A `single` key that contains an array of categories, where each category is an object containing:
    - A `category` key that contains the name of the category
    - A `clues` key that contains an array of clues, where each clue is an object containing:
      - A `value` key that contains the integer dollar value of the clue
      - A `clue` key that contains the clue
      - A `solution` key that contains the solution
      - An optional `dailyDouble` key, set to `true` if the clue is a daily double
      - An optional `html` tag to treat the clue and solution text as HTML
      - An optional `chosen` key, set to `true` if the clue has already been chosen (should be omitted if starting game from the beginning)
  - A `double` key that contains an array of categories, structured like the `single` round.
  - A `final` key that contains an object with:
    - A `category` key that contains the Final Jeopardy category
    - A `clue` key that contains the Final Jeopardy clue
    - A `solution` key that contains the Final Jeopardy solution
- An optional `players` key that contains an array of players, where each player is an object containing:
  - A `name` key with the player's name
  - A `score` key with the player's score (should initially be 0)
  - A `correct` key with the player's number of correct responses so far (should initially be 0)
  - An `incorrect` key with the player's number of incorrect responses so far (should initially be 0)
- An optional `round` key indicating which round to begin with (should initially be "single")
