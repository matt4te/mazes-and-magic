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

## Between runs
Approved by Matt on 2026-12-28 (`src/homeLines.ts`). The first line of each list the first time, then the others in turn.

After a first boss win, once the village has had its line: you read by your fire, and that's how the spells below come back.
- "You could go deeper. But you're tired, and your bag is full of things nobody has seen in years. So you go home, light the fire, and read."
- "Soup first. Then the books. Then, finally, your own bed."
- "You meant to read one page. That was four candles ago."

After a death, another of your heroes drags you home. The name is theirs.
- "Your lantern goes out. But nobody gets left down there. Sitka finds you, and drags you home by the boots."
- "The dungeon keeps your gold. It doesn't get to keep you."
- "Sitka says you're heavier than you look."
- "You wake up in your own bed, with soup on the table and a new scar."
- "'Same time tomorrow?' asks Sitka. If only there were one."

## Spells remembered
The opening's "last four spells anyone remembers": the others come back as bosses fall for the first time and as heroes join (`src/lessons.ts`). Approved by Matt.

- Goblin King (Blink, Lightning, Gust): "With the goblins quiet, people start talking again. Between them, they remember three spells."
- Spider Queen (Thorns): "Under her webs, the brambles are still alive. Someone remembers how to make them grow."
- Lurker (Hex): "Now that nobody fears the dark, someone remembers how to confuse what lives in it."
- Skeleton Warrior (Banish): "The gravedigger remembers the words that keep the dead lying down."
- Forge Golem (Ember): "The smith finds one coal still warm, and remembers what else fire can do."
- Wraith (Drain): "After a good night's sleep, the healer remembers a spell she had been too scared to say aloud."
- Mirror Witch (Decoy): "Your reflection shows you one last trick: how to be in two places."
- Sitka (Flare): "The moon taught me this one. It's only borrowed, but it's bright."
- Petra (Quake): "Hit the floor. Really hard. That's it. That's the spell."
- Moose (Possess): "Just freaking even stare until they do what you want. I don't freaking even blink. Works on every stinking human."
- Nib (Swap): "My best trade. You stand there, they stand here. No refunds."
- Fojo (Recall): "First rule of breaking in: know your way out."

### Classes
They come on a card of their own, right after the spell (`classes` in `src/lessons.ts`). Approved by Matt on 2026-12-28.

- Goblin King (Duelist, Pathfinder): "The old guard picks up his sword again, and the mapmaker her lantern. Each can teach you how they used to do it."
- Spider Queen (Shade): "The weaver watched her hunt for years. Sit still for long enough, she says, and nobody sees you."
- Petra (Berserker): "When you're nearly down, hit harder. That's when they stop expecting it."
- Skeleton Warrior (Gravecaller): "He knows the words that do the opposite, too. He says to ask the dead nicely."
- Forge Golem (Warden): "The smith is making shields again. The first one off the anvil is yours."
- Wraith (Channeler): "It's quiet enough to hear the magic again. It comes in threes, the healer says. It always did."
- Nib (Goldblood): "Free advice, just this once. Don't spend your gold. Hold it. It likes that."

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

## Sitka, as she joins
A moon huntress, after Artemis. Four boxes, after the first win over the Goblin King (`src/heroes.ts`). The stag is the one in her show on the title screen: she draws him in the stars with one arrow, and he steals her hood.

1. "You got the king? I've been tracking him for three nights. Well. It's all one night now."
2. "I'm Sitka. I hunt by moonlight. Since the dawn was stolen, the moon hasn't had a single night off."
3. "She's tired. So am I. So now I'm hunting whoever took the sun."
4. "Take me along. I don't miss. Just don't ask about the stag."

## How Moose talks
"Freaking", "stinking" and "even", and best of all "freaking even", whether it makes sense or not: it's the voice Matt's family does for him at home. Every new line of his should have some. Only what he says himself, not what the game says about him. His lines are in `src/friend.ts` and `src/lessons.ts`.
