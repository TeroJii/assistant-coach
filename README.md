# assistant-coach
Helps your team to split time on the field evenly.

## What is assistant-coach

Based on vanilla Javascript, assistant coach provides a simple applications that runs on your browser window, with mobile optimisation. 

## First draft

Open `index.html` in a browser. On the Setup tab, set the game and suggested substitution lengths,
enter a goalie and field players (one per line), choose the number of field
players, enter the opposing team name and choose whether your team is home or away,
and either shuffle or manually select the starting field players. For manual selection,
choose exactly the configured number of field players and select "Use selected lineup".
On the Game tab, start the game to track field
time; the next-up list pairs available substitutes ranked by least field time with the players coming off. When a
shift is due, swap players to rotate the next-up players onto the field. Pause
and resume the game timer as needed. Player field time refreshes every five
seconds. Use the score buttons to update the scoreboard; starting a new game resets the score.

1 ) Assistant coach asks for the length of the game, number of players on the field.
2) assistant coach let's you input the name of the field players and the goalie. It then distributes the time on the field evenly
3) the user can choose the length of the shift before new players are substituted.
4) the app runs a timer and let's the coach know when it is time to make the substitutions

## GitHub Pages

In the repository's Pages settings, set the build and deployment source to
**GitHub Actions**. Pushes to `main` then publish the static site automatically;
pull requests to `main` only check that the site can be staged.
