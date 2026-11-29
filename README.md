# Platform Change

A passenger has just missed a connection at East Croydon. Which train to London Victoria can they still reach?

[Try the demo](https://kim2choi.github.io/platform-change/)

![Three departures from East Croydon alongside a preview of the selected transfer](assets/preview.webp)

## Design notes

**Show the time left after the walk.** At 18:24, the 18:31 departure is seven minutes away. Walking to platform 4 takes four minutes in this scenario, leaving three minutes to spare. Staying on platform 1 means a later arrival and no walking.

**Show what changes when stairs are ruled out.** Turn on “Step-free transfer”. The nine-minute lift route puts the first train two minutes out of reach. The row stays visible with the reason, and the 18:37 train becomes the selection. Turn the switch off to return to your original choice. An explicit train selection always takes priority.

**Make the next action clear.** Selecting a row previews the route. Saving it puts the boarding platform first and gives timed instructions. You can compare other trains without losing the saved plan, or restore the previous one. Plans stay in the current browser tab. [View the saved plan](assets/saved-plan.webp)

## Basis and limits

National Rail includes interchange time in journey planning, and East Croydon lists step-free platform access and lifts. Those two details informed the comparison. The departures, platforms and walking times here are fictional. [Changing trains](https://www.nationalrail.co.uk/travel-information/changing-trains/) · [East Croydon station](https://www.nationalrail.co.uk/stations/east-croydon/)

This is an independent design exercise. Passenger usability has yet to be tested. A first session would ask people to choose a train without using stairs, name the time left after the transfer, and change their choice without losing their original plan.

## Run locally

Open `index.html` in a browser. No install or network connection is needed. Run `node --test tests/journey.test.cjs` to check the six walking-time scenarios, selection rules and boarding instructions.

The station illustration was generated for this project.
