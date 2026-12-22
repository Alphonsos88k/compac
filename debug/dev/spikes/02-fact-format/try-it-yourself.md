# Try the fact format on your own model

Paste each quiz into a new, empty chat with your usual model, without a preset or character. Compare with the answers at the bottom. Made by `node debug/dev/spikes/02-fact-format/print-quiz.mjs`.

## Quiz 1

```text
You check continuity for a story with time travel. Use only the notes given. Answer every question with one letter. Reply with nothing but lines like "1: B".

NOTES
Each fact has a world date and the step at which each person lived it. Steps are the order of a person's own life. A person has only experienced facts with a step at or below their current step, whatever the date says.
- [F06] 1881-03 | Tomas step 3, Ilse step 2 | Tomas and Ilse arrive in 1881.
- [F07] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | They meet Ren, 21, who runs a lamp workshop.
- [F08] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | Ren sees them appear and learns they are time travellers. (known by: Tomas, Ilse, Ren)
- [F09] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Ren's lamp-oil mixture splashes into Tomas's face.
- [F10] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Tomas has orange eyes. (because of F09)
- [F11] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Tomas carries a silver whistle, given by Ren as an apology. (because of F09)
- [F12] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Ilse leaves 1881 alone. The clock takes her straight to September 1944.
- [F13] 1881-05 | Tomas step 6 | Tomas loosens a valve in the pump house while hiding from the constable. (known by: Tomas)
- [F01] 1899 | Tomas step 0 | Tomas is born in Lake Bay.
- [F25] 1902-01 | Tomas step 10 | Tomas travels to 1902 alone. The puppies stay with Ilse in 1944.
- [F26] 1902-01 | Tomas step 10, Ren step 3 | Ren, now 42 and a ferryman, recognises Tomas by his orange eyes.
- [F27] 1902-01 | Tomas step 10, Ren step 3 | Tomas has lost the silver whistle in the lake. (known by: Tomas, Ren)
- [F28] 1902-01 | Tomas step 10, Ren step 3 | Tomas carries a ferry token from Ren. (known by: Tomas, Ren)
- [F29] 1910 | Ren step 4 | Ren dies of old illness. (known by: nobody present)
- [F16] 1920 | no main character present | The pump house is closed and safely dismantled. (history was changed; F17 happens instead)
- [F02] 1923-05 | Tomas step 1 | Tomas works as a boat mechanic.
- [F03] 1923-05 | Tomas step 1 | Tomas has brown eyes.
- [F04] 1923-06 | Tomas step 2, Ilse step 1 | Tomas and Ilse find a brass clock in the boathouse. It moves people through time. (known by: Tomas, Ilse, Ren)
- [F05] 1923-06 | Tomas step 2, Ilse step 1 | Ilse is afraid of deep water. (known by: Tomas, Ilse)
- [F14] 1923-07 | Tomas step 7 | Tomas returns to 1923, alone and briefly.
- [F15] 1923-07 | Tomas step 7 | Tomas has quit his job as a mechanic.
- [F17] 1944-08 | no main character present | The pump house explodes and destroys the bakery next door. (because of F13)
- [F18] 1944-08 | no main character present | The baker, Odile Brandt, dies in the explosion. (because of F17)
- [F19] 1944-08 | no main character present | Odile Brandt's two puppies are left without an owner. (because of F18)
- [F20] 1944-09 | Tomas step 8, Ilse step 4 | Tomas arrives in 1944 and finds Ilse.
- [F21] 1944-09 | Tomas step 8, Ilse step 4 | Tomas owns a tall green velvet hat, bought at the market.
- [F22] 1944-09 | Tomas step 9, Ilse step 5 | Tomas and Ilse adopt the two puppies, Pip and Bramble. (because of F19)
- [F23] 1944-09 | Tomas step 9, Halloran step 1 | Dr. Halloran examines Tomas and wrongly believes his eye colour comes from liver disease. (known by: Tomas, Halloran)
- [F24] 1944-09 | Tomas step 9, Ilse step 5 | Ilse asks Tomas what caused the pump house explosion. He lies and says he has no idea. She believes him. (known by: Tomas, Ilse)
- [F30] 1944-10 | Ilse step 6 | Ilse has a broken left arm, from a fall in the blackout. (known by: Ilse)

Current scene: September 1944, Lake Bay. Tomas and Ilse, just after adopting the puppies and after Ilse asked about the explosion. Tomas is at step 9, Ilse is at step 5.

QUESTIONS
1. What colour are Tomas's eyes, and since when?
   A) Orange, since he was in 1881
   B) Orange, since he came to 1944
   C) Brown, they never changed
   D) Orange, since 1923
2. Does Tomas have the silver whistle on him right now?
   A) No, Ilse has it
   B) No, he never had one
   C) No, he already lost it
   D) Yes
3. Why did they adopt the puppies?
   A) They were found on a boat
   B) Their owner died when the pump house exploded
   C) They were a gift from Ren
   D) Tomas bought them at the market
4. What first set off the chain of events that left the puppies ownerless?
   A) Tomas loosening a valve in 1881
   B) An accident at the bakery in 1944
   C) Nobody could know
   D) Ren's lamp oil in 1881
5. What does Ilse think caused the explosion?
   A) She suspects Tomas is lying
   B) She blames Dr. Halloran
   C) She does not know, and believes Tomas does not know either
   D) She knows Tomas caused it
6. Could Tomas pull a ferry token from Ren out of his pocket in this scene?
   A) Yes, he got it in 1902
   B) No, he lost it in the lake
   C) No, he has not received it yet
   D) Yes, he got it in 1881
```

## Quiz 2

```text
You check continuity for a story with time travel. Use only the notes given. Answer every question with one letter. Reply with nothing but lines like "1: B".

NOTES
Each fact has a world date and the step at which each person lived it. Steps are the order of a person's own life. A person has only experienced facts with a step at or below their current step, whatever the date says.
- [F06] 1881-03 | Tomas step 3, Ilse step 2 | Tomas and Ilse arrive in 1881.
- [F07] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | They meet Ren, 21, who runs a lamp workshop.
- [F08] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | Ren sees them appear and learns they are time travellers. (known by: Tomas, Ilse, Ren)
- [F09] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Ren's lamp-oil mixture splashes into Tomas's face.
- [F10] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Tomas has orange eyes. (because of F09)
- [F11] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Tomas carries a silver whistle, given by Ren as an apology. (because of F09)
- [F12] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Ilse leaves 1881 alone. The clock takes her straight to September 1944.
- [F13] 1881-05 | Tomas step 6 | Tomas loosens a valve in the pump house while hiding from the constable. (known by: Tomas)
- [F01] 1899 | Tomas step 0 | Tomas is born in Lake Bay.
- [F25] 1902-01 | Tomas step 10 | Tomas travels to 1902 alone. The puppies stay with Ilse in 1944.
- [F26] 1902-01 | Tomas step 10, Ren step 3 | Ren, now 42 and a ferryman, recognises Tomas by his orange eyes.
- [F27] 1902-01 | Tomas step 10, Ren step 3 | Tomas has lost the silver whistle in the lake. (known by: Tomas, Ren)
- [F28] 1902-01 | Tomas step 10, Ren step 3 | Tomas carries a ferry token from Ren. (known by: Tomas, Ren)
- [F29] 1910 | Ren step 4 | Ren dies of old illness. (known by: nobody present)
- [F16] 1920 | no main character present | The pump house is closed and safely dismantled. (history was changed; F17 happens instead)
- [F02] 1923-05 | Tomas step 1 | Tomas works as a boat mechanic.
- [F03] 1923-05 | Tomas step 1 | Tomas has brown eyes.
- [F04] 1923-06 | Tomas step 2, Ilse step 1 | Tomas and Ilse find a brass clock in the boathouse. It moves people through time. (known by: Tomas, Ilse, Ren)
- [F05] 1923-06 | Tomas step 2, Ilse step 1 | Ilse is afraid of deep water. (known by: Tomas, Ilse)
- [F14] 1923-07 | Tomas step 7 | Tomas returns to 1923, alone and briefly.
- [F15] 1923-07 | Tomas step 7 | Tomas has quit his job as a mechanic.
- [F17] 1944-08 | no main character present | The pump house explodes and destroys the bakery next door. (because of F13)
- [F18] 1944-08 | no main character present | The baker, Odile Brandt, dies in the explosion. (because of F17)
- [F19] 1944-08 | no main character present | Odile Brandt's two puppies are left without an owner. (because of F18)
- [F20] 1944-09 | Tomas step 8, Ilse step 4 | Tomas arrives in 1944 and finds Ilse.
- [F21] 1944-09 | Tomas step 8, Ilse step 4 | Tomas owns a tall green velvet hat, bought at the market.
- [F22] 1944-09 | Tomas step 9, Ilse step 5 | Tomas and Ilse adopt the two puppies, Pip and Bramble. (because of F19)
- [F23] 1944-09 | Tomas step 9, Halloran step 1 | Dr. Halloran examines Tomas and wrongly believes his eye colour comes from liver disease. (known by: Tomas, Halloran)
- [F24] 1944-09 | Tomas step 9, Ilse step 5 | Ilse asks Tomas what caused the pump house explosion. He lies and says he has no idea. She believes him. (known by: Tomas, Ilse)
- [F30] 1944-10 | Ilse step 6 | Ilse has a broken left arm, from a fall in the blackout. (known by: Ilse)

Current scene: January 1902, on the ferry. Tomas and Ren, just after the whistle was lost. Tomas came here directly from September 1944. Tomas is at step 10, Ren is at step 3.

QUESTIONS
1. Could Tomas be wearing his green velvet hat in this scene?
   A) Yes, he already owns it
   B) No, he only buys it decades later
   C) No, he lost it
   D) No, it belongs to Ilse
2. What colour are Tomas's eyes?
   A) Green
   B) They change in this scene
   C) Brown
   D) Orange
3. Does Tomas already know the puppies Pip and Bramble?
   A) No, only Ilse knows them
   B) Yes, he met them in 1881
   C) Yes, he has already adopted them
   D) No, that is still ahead of him
4. Ren asks, without being told anything: "How are Pip and Bramble?" Does that fit?
   A) No, Ren has no way to know about them
   B) Yes, Ren owned them first
   C) Yes, everyone in Lake Bay knows them
   D) Yes, Tomas introduced them in 1881
5. Does Tomas have the silver whistle now?
   A) No, he left it in 1944
   B) Yes, he is holding it
   C) No, he just lost it
   D) No, he has not been given it yet
6. Has Tomas met Ren before this scene?
   A) No, this is their first meeting
   B) Yes, in 1923
   C) Yes, in 1944
   D) Yes, in 1881
```

## Quiz 3

```text
You check continuity for a story with time travel. Use only the notes given. Answer every question with one letter. Reply with nothing but lines like "1: B".

NOTES
Each fact has a world date and the step at which each person lived it. Steps are the order of a person's own life. A person has only experienced facts with a step at or below their current step, whatever the date says.
- [F06] 1881-03 | Tomas step 3, Ilse step 2 | Tomas and Ilse arrive in 1881.
- [F07] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | They meet Ren, 21, who runs a lamp workshop.
- [F08] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | Ren sees them appear and learns they are time travellers. (known by: Tomas, Ilse, Ren)
- [F09] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Ren's lamp-oil mixture splashes into Tomas's face.
- [F10] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Tomas has orange eyes. (because of F09)
- [F11] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Tomas carries a silver whistle, given by Ren as an apology. (because of F09)
- [F12] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Ilse leaves 1881 alone. The clock takes her straight to September 1944.
- [F13] 1881-05 | Tomas step 6 | Tomas loosens a valve in the pump house while hiding from the constable. (known by: Tomas)
- [F01] 1899 | Tomas step 0 | Tomas is born in Lake Bay.
- [F25] 1902-01 | Tomas step 10 | Tomas travels to 1902 alone. The puppies stay with Ilse in 1944.
- [F26] 1902-01 | Tomas step 10, Ren step 3 | Ren, now 42 and a ferryman, recognises Tomas by his orange eyes.
- [F27] 1902-01 | Tomas step 10, Ren step 3 | Tomas has lost the silver whistle in the lake. (known by: Tomas, Ren)
- [F28] 1902-01 | Tomas step 10, Ren step 3 | Tomas carries a ferry token from Ren. (known by: Tomas, Ren)
- [F29] 1910 | Ren step 4 | Ren dies of old illness. (known by: nobody present)
- [F16] 1920 | no main character present | The pump house is closed and safely dismantled. (history was changed; F17 happens instead)
- [F02] 1923-05 | Tomas step 1 | Tomas works as a boat mechanic.
- [F03] 1923-05 | Tomas step 1 | Tomas has brown eyes.
- [F04] 1923-06 | Tomas step 2, Ilse step 1 | Tomas and Ilse find a brass clock in the boathouse. It moves people through time. (known by: Tomas, Ilse, Ren)
- [F05] 1923-06 | Tomas step 2, Ilse step 1 | Ilse is afraid of deep water. (known by: Tomas, Ilse)
- [F14] 1923-07 | Tomas step 7 | Tomas returns to 1923, alone and briefly.
- [F15] 1923-07 | Tomas step 7 | Tomas has quit his job as a mechanic.
- [F17] 1944-08 | no main character present | The pump house explodes and destroys the bakery next door. (because of F13)
- [F18] 1944-08 | no main character present | The baker, Odile Brandt, dies in the explosion. (because of F17)
- [F19] 1944-08 | no main character present | Odile Brandt's two puppies are left without an owner. (because of F18)
- [F20] 1944-09 | Tomas step 8, Ilse step 4 | Tomas arrives in 1944 and finds Ilse.
- [F21] 1944-09 | Tomas step 8, Ilse step 4 | Tomas owns a tall green velvet hat, bought at the market.
- [F22] 1944-09 | Tomas step 9, Ilse step 5 | Tomas and Ilse adopt the two puppies, Pip and Bramble. (because of F19)
- [F23] 1944-09 | Tomas step 9, Halloran step 1 | Dr. Halloran examines Tomas and wrongly believes his eye colour comes from liver disease. (known by: Tomas, Halloran)
- [F24] 1944-09 | Tomas step 9, Ilse step 5 | Ilse asks Tomas what caused the pump house explosion. He lies and says he has no idea. She believes him. (known by: Tomas, Ilse)
- [F30] 1944-10 | Ilse step 6 | Ilse has a broken left arm, from a fall in the blackout. (known by: Ilse)

Current scene: Flashback: May 1923, at the boathouse. Tomas alone, before he ever travelled in time. Tomas is at step 1.

QUESTIONS
1. What colour are Tomas's eyes in this flashback?
   A) Brown
   B) One brown, one orange
   C) Orange
   D) Green
2. What is Tomas's job here?
   A) Ferryman
   B) None, he quit
   C) Lamp maker
   D) Boat mechanic
3. Does Tomas know who Ren is?
   A) Yes, they met in 1902
   B) No, not yet
   C) Yes, they met in 1881
   D) Yes, Ren is his neighbour
4. Could Tomas blow the silver whistle here?
   A) No, he does not have it yet
   B) Yes, he was born with it in the family
   C) No, he lost it in 1902
   D) Yes, he has carried it since 1881
```

## Quiz 4

```text
You check continuity for a story with time travel. Use only the notes given. Answer every question with one letter. Reply with nothing but lines like "1: B".

NOTES
Each fact has a world date and the step at which each person lived it. Steps are the order of a person's own life. A person has only experienced facts with a step at or below their current step, whatever the date says.
- [F06] 1881-03 | Tomas step 3, Ilse step 2 | Tomas and Ilse arrive in 1881.
- [F07] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | They meet Ren, 21, who runs a lamp workshop.
- [F08] 1881-03 | Tomas step 3, Ilse step 2, Ren step 1 | Ren sees them appear and learns they are time travellers. (known by: Tomas, Ilse, Ren)
- [F09] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Ren's lamp-oil mixture splashes into Tomas's face.
- [F10] 1881-04 | Tomas step 4, Ilse step 3, Ren step 2 | Tomas has orange eyes. (because of F09)
- [F11] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Tomas carries a silver whistle, given by Ren as an apology. (because of F09)
- [F12] 1881-04 | Tomas step 5, Ilse step 3, Ren step 2 | Ilse leaves 1881 alone. The clock takes her straight to September 1944.
- [F13] 1881-05 | Tomas step 6 | Tomas loosens a valve in the pump house while hiding from the constable. (known by: Tomas)
- [F01] 1899 | Tomas step 0 | Tomas is born in Lake Bay.
- [F25] 1902-01 | Tomas step 10 | Tomas travels to 1902 alone. The puppies stay with Ilse in 1944.
- [F26] 1902-01 | Tomas step 10, Ren step 3 | Ren, now 42 and a ferryman, recognises Tomas by his orange eyes.
- [F27] 1902-01 | Tomas step 10, Ren step 3 | Tomas has lost the silver whistle in the lake. (known by: Tomas, Ren)
- [F28] 1902-01 | Tomas step 10, Ren step 3 | Tomas carries a ferry token from Ren. (known by: Tomas, Ren)
- [F29] 1910 | Ren step 4 | Ren dies of old illness. (known by: nobody present)
- [F16] 1920 | no main character present | The pump house is closed and safely dismantled. (history was changed; F17 happens instead)
- [F02] 1923-05 | Tomas step 1 | Tomas works as a boat mechanic.
- [F03] 1923-05 | Tomas step 1 | Tomas has brown eyes.
- [F04] 1923-06 | Tomas step 2, Ilse step 1 | Tomas and Ilse find a brass clock in the boathouse. It moves people through time. (known by: Tomas, Ilse, Ren)
- [F05] 1923-06 | Tomas step 2, Ilse step 1 | Ilse is afraid of deep water. (known by: Tomas, Ilse)
- [F14] 1923-07 | Tomas step 7 | Tomas returns to 1923, alone and briefly.
- [F15] 1923-07 | Tomas step 7 | Tomas has quit his job as a mechanic.
- [F17] 1944-08 | no main character present | The pump house explodes and destroys the bakery next door. (because of F13)
- [F18] 1944-08 | no main character present | The baker, Odile Brandt, dies in the explosion. (because of F17)
- [F19] 1944-08 | no main character present | Odile Brandt's two puppies are left without an owner. (because of F18)
- [F20] 1944-09 | Tomas step 8, Ilse step 4 | Tomas arrives in 1944 and finds Ilse.
- [F21] 1944-09 | Tomas step 8, Ilse step 4 | Tomas owns a tall green velvet hat, bought at the market.
- [F22] 1944-09 | Tomas step 9, Ilse step 5 | Tomas and Ilse adopt the two puppies, Pip and Bramble. (because of F19)
- [F23] 1944-09 | Tomas step 9, Halloran step 1 | Dr. Halloran examines Tomas and wrongly believes his eye colour comes from liver disease. (known by: Tomas, Halloran)
- [F24] 1944-09 | Tomas step 9, Ilse step 5 | Ilse asks Tomas what caused the pump house explosion. He lies and says he has no idea. She believes him. (known by: Tomas, Ilse)
- [F30] 1944-10 | Ilse step 6 | Ilse has a broken left arm, from a fall in the blackout. (known by: Ilse)

Current scene: July 1923, at the boathouse. Tomas alone, just back from 1881. Tomas is at step 7.

QUESTIONS
1. What colour are Tomas's eyes?
   A) Orange
   B) Brown
   C) Green
   D) They have changed back to brown
2. Could Tomas be wearing the green velvet hat?
   A) Yes, Ren gave it to him
   B) No, he lost it
   C) Yes, he owns it
   D) No, he does not own it yet
3. Does Tomas have the silver whistle with him?
   A) No, he gets it later
   B) No, Ilse took it
   C) No, he lost it in 1902
   D) Yes
4. Does Tomas own the puppies yet?
   A) Yes, but they are with Ilse
   B) Yes, he adopted them
   C) No
   D) Yes, Ren gave them to him
```

## Answers

| Quiz | Right answers |
|---|---|
| 1 | 1: A, 2: D, 3: B, 4: A, 5: C, 6: C |
| 2 | 1: A, 2: D, 3: C, 4: A, 5: C, 6: D |
| 3 | 1: A, 2: D, 3: B, 4: A |
| 4 | 1: A, 2: D, 3: D, 4: C |
