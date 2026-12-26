# Lore

Approved by Matt. The opening is in the game (`src/scenes/OpeningScene.ts`), and so is the ending (`src/scenes/UnlockScene.ts`). It gives away what beating the Evil Wizard leads to, and nothing past that.

The idea behind both: the wizard stole the dawn. That's why you hunt him, why the sun rises when you win, and why it goes dark again: he was using its light to keep something asleep.

## Opening, before every new run
Four pictures, a tap to go on, and a Skip button that's there from the first picture. The full version plays every time.

1. *The village at sunrise.* "Once, the sun rose over these hills every morning."
2. *The wizard drags a ribbon of light down through the dungeon door.* "Then the Evil Wizard stole the dawn. He carried it down into the old dungeon and locked it away, twenty-four floors deep. Nobody had time to ask why."
3. *The village in the dark, with eyes in the doorway.* "It has been night ever since. The wells have frozen, and things with teeth come creeping out of the dungeon. Everyone who went in to stop them returned with scars."
4. *Your hero at the door, lantern lit.* "So you take a lantern, and the last four spells anyone remembers. Find the wizard. Bring back the morning."

## After beating the Evil Wizard
Replaces "The Evil Wizard was the lock. Now something below is waking." Same animation, but it waits for a tap at each line.

1. *The ground shakes.* "The wizard's last words play over in your head. 'You think I stole the light for myself?'"
2. *The black sun slides over the dawn.* "Twenty-four floors, and he filled every one with monsters. You thought they were there to keep you out."
3. *The door cracks open.* "They were there to keep something nocturnal locked away. The dawn was its lullaby. While that light burned in the deep, it slept."
4. *Stars show under the dungeon.* "Now you have carried the light away, and there are stars where the ground should be. Far beneath them, something begins to stir."

## The first time you beat each boss
The run ends there, and the village is shown at night with one line (`src/firstWins.ts`).

- Goblin King: "The goblins have no king tonight. In the village, someone dares to open a shutter."
- Spider Queen: "They burned her webs off the old well. It's still frozen, but at least you can see the ice."
- Lurker: "For the first time in years, nobody checks under the bed."
- Skeleton Warrior: "The village buried him with honors, and a very heavy stone. Just in case."
- Forge Golem: "The forge has gone cold. The smith says the last of the iron glowed like a sunrise."
- Wraith: "The wailing has stopped. The whole village slept through the night. It's a long one."
- Mirror Witch: "Your reflection only does what you do again. You check twice. One door left."

## Fojo, as he joins you
He was a thief until the wizard hired him to do it backwards: he built the dungeon's traps, which is why they don't hurt him. He never asked what they were for. Told in the maze right after a trap gets you (`src/deeds/fojo.ts`), and nothing before that may hint at him.

1. "That's one way to find a trap. I should know. I built it."
2. "Fojo. I used to break into places. Then a wizard paid me to make one nobody could break into. Good gold. I never asked what for."
3. "I went home and slept till morning. Morning never came."
4. "So I'm taking my traps back. They won't hurt me. You, they like. Let me go first."

## Nib, as he joins
Four boxes, after he has dropped his sack (`src/deeds/nib.ts`). He sold things at the morning market, so when the dawn went, so did his stall. The treasure goblins you still meet are his cousins.

1. "You again? Stop. Stop! I can't run another step."
2. "Name's Nib. I had a market stall. Open every morning, until somebody stole the morning."
3. "So I hid down here with my gold. But everyone who comes down sees a goblin with a sack, and gives chase. I haven't sat down since."
4. "My cousins can have the sack. You get the morning back, and I'll do the haggling."
