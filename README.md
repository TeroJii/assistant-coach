# Assistant Coach

Assistant Coach helps coaches share field time more evenly during a game. It
runs in your browser and works on mobile devices, keeping track of playing time
and suggesting substitutions as the game progresses.

## How to use it

Navigate to <https://terojii.github.io/assistant-coach/>. 
(Open `index.html` in a browser to run locally.)

1. On the **Setup** tab, enter the game length and suggested substitution
   length in minutes. Optionally enter the opposing team name and choose whether
   your team is home or away.
2. Enter the goalie's name and the field players' names, one per line. Set the
   number of field players on the field, excluding the goalie. Include at least
   that many field players; add more if you have substitutes.
3. Select **Shuffle starting lineup**, or select **Choose starting lineup
   manually**, choose exactly the required number of field players, and select
   **Use selected lineup**.
4. On the **Game** tab, select **Start game**. The timer, current lineup, next
   substitutions, and field time are shown here. Use **Pause game** and
   **Resume game** as needed.
5. When a substitution is due, the page displays a reminder. Make the
   suggested substitutions and select **Swap players** to update the lineup.
   The suggestions bring on available players with the least field time and
   take off players with the most. If there are no substitutes, no swap is
   available. The goalie is not included in the rotation or field-time totals.
6. Use **Score** and **Score opposition** to update the scoreboard. Starting a
   new game resets the score and field-time totals.
