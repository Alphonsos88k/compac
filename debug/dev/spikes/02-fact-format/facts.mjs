// 30 test facts. Every fact has a world date AND the step in each present character's own life.
// steps: the order that person lived it. key/value: a state that a later fact can replace (ends).
// because: cause links. knows: who learned it. replacedBy: old history, undone by a change in the past.
export const facts = [
    { id: 'F01', date: '1899', text: 'Tomas is born in Lake Bay.', steps: { Tomas: 0 }, src: 2 },
    { id: 'F02', date: '1923-05', text: 'Tomas works as a boat mechanic.', steps: { Tomas: 1 }, state: 'Tomas', endedBy: 'F15', src: 4 },
    { id: 'F03', date: '1923-05', text: 'Tomas has brown eyes.', steps: { Tomas: 1 }, state: 'Tomas', endedBy: 'F10', src: 4 },
    { id: 'F04', date: '1923-06', text: 'Tomas and Ilse find a brass clock in the boathouse. It moves people through time.', steps: { Tomas: 2, Ilse: 1 }, knows: ['Tomas', 'Ilse', 'Ren'], src: 11 },
    { id: 'F05', date: '1923-06', text: 'Ilse is afraid of deep water.', steps: { Tomas: 2, Ilse: 1 }, state: 'Ilse', knows: ['Tomas', 'Ilse'], src: 13 },
    { id: 'F06', date: '1881-03', text: 'Tomas and Ilse arrive in 1881.', steps: { Tomas: 3, Ilse: 2 }, src: 19 },
    { id: 'F07', date: '1881-03', text: 'They meet Ren, 21, who runs a lamp workshop.', steps: { Tomas: 3, Ilse: 2, Ren: 1 }, src: 21 },
    { id: 'F08', date: '1881-03', text: 'Ren sees them appear and learns they are time travellers.', steps: { Tomas: 3, Ilse: 2, Ren: 1 }, knows: ['Tomas', 'Ilse', 'Ren'], src: 22 },
    { id: 'F09', date: '1881-04', text: "Ren's lamp-oil mixture splashes into Tomas's face.", steps: { Tomas: 4, Ilse: 3, Ren: 2 }, src: 30 },
    { id: 'F10', date: '1881-04', text: 'Tomas has orange eyes.', steps: { Tomas: 4, Ilse: 3, Ren: 2 }, state: 'Tomas', because: ['F09'], src: 31 },
    { id: 'F11', date: '1881-04', text: 'Tomas carries a silver whistle, given by Ren as an apology.', steps: { Tomas: 5, Ilse: 3, Ren: 2 }, state: 'Tomas', endedBy: 'F27', because: ['F09'], src: 34 },
    { id: 'F12', date: '1881-04', text: 'Ilse leaves 1881 alone. The clock takes her straight to September 1944.', steps: { Tomas: 5, Ilse: 3, Ren: 2 }, src: 38 },
    { id: 'F13', date: '1881-05', text: 'Tomas loosens a valve in the pump house while hiding from the constable.', steps: { Tomas: 6 }, knows: ['Tomas'], src: 44 },
    { id: 'F14', date: '1923-07', text: 'Tomas returns to 1923, alone and briefly.', steps: { Tomas: 7 }, src: 52 },
    { id: 'F15', date: '1923-07', text: 'Tomas has quit his job as a mechanic.', steps: { Tomas: 7 }, state: 'Tomas', src: 53 },
    { id: 'F16', date: '1920', text: 'The pump house is closed and safely dismantled.', steps: {}, replacedBy: 'F17', src: 8 },
    { id: 'F17', date: '1944-08', text: 'The pump house explodes and destroys the bakery next door.', steps: {}, because: ['F13'], src: 60 },
    { id: 'F18', date: '1944-08', text: 'The baker, Odile Brandt, dies in the explosion.', steps: {}, because: ['F17'], src: 61 },
    { id: 'F19', date: '1944-08', text: "Odile Brandt's two puppies are left without an owner.", steps: {}, because: ['F18'], src: 61 },
    { id: 'F20', date: '1944-09', text: 'Tomas arrives in 1944 and finds Ilse.', steps: { Tomas: 8, Ilse: 4 }, src: 64 },
    { id: 'F21', date: '1944-09', text: 'Tomas owns a tall green velvet hat, bought at the market.', steps: { Tomas: 8, Ilse: 4 }, state: 'Tomas', src: 67 },
    { id: 'F22', date: '1944-09', text: 'Tomas and Ilse adopt the two puppies, Pip and Bramble.', steps: { Tomas: 9, Ilse: 5 }, because: ['F19'], src: 72 },
    { id: 'F23', date: '1944-09', text: "Dr. Halloran examines Tomas and wrongly believes his eye colour comes from liver disease.", steps: { Tomas: 9, Halloran: 1 }, knows: ['Tomas', 'Halloran'], src: 75 },
    { id: 'F24', date: '1944-09', text: 'Ilse asks Tomas what caused the pump house explosion. He lies and says he has no idea. She believes him.', steps: { Tomas: 9, Ilse: 5 }, knows: ['Tomas', 'Ilse'], src: 78 },
    { id: 'F25', date: '1902-01', text: 'Tomas travels to 1902 alone. The puppies stay with Ilse in 1944.', steps: { Tomas: 10 }, src: 84 },
    { id: 'F26', date: '1902-01', text: 'Ren, now 42 and a ferryman, recognises Tomas by his orange eyes.', steps: { Tomas: 10, Ren: 3 }, src: 86 },
    { id: 'F27', date: '1902-01', text: 'Tomas has lost the silver whistle in the lake.', steps: { Tomas: 10, Ren: 3 }, state: 'Tomas', knows: ['Tomas', 'Ren'], src: 90 },
    { id: 'F28', date: '1902-01', text: 'Tomas carries a ferry token from Ren.', steps: { Tomas: 10, Ren: 3 }, state: 'Tomas', knows: ['Tomas', 'Ren'], src: 91 },
    { id: 'F29', date: '1910', text: 'Ren dies of old illness.', steps: { Ren: 4 }, knows: [], src: 92 },
    { id: 'F30', date: '1944-10', text: 'Ilse has a broken left arm, from a fall in the blackout.', steps: { Ilse: 6 }, state: 'Ilse', knows: ['Ilse'], src: 97 },
];

// Where the story "is" when each group of questions is asked.
export const scenes = {
    'sept-1944': { date: '1944-09', present: { Tomas: 9, Ilse: 5 }, line: 'September 1944, Lake Bay. Tomas and Ilse, just after adopting the puppies and after Ilse asked about the explosion.' },
    'jan-1902': { date: '1902-01', present: { Tomas: 10, Ren: 3 }, line: 'January 1902, on the ferry. Tomas and Ren, just after the whistle was lost. Tomas came here directly from September 1944.' },
    'may-1923': { date: '1923-05', present: { Tomas: 1 }, line: 'Flashback: May 1923, at the boathouse. Tomas alone, before he ever travelled in time.' },
    'july-1923': { date: '1923-07', present: { Tomas: 7 }, line: 'July 1923, at the boathouse. Tomas alone, just back from 1881.' },
};

// First option is always the right one; the runner shuffles them.
export const questions = [
    { scene: 'sept-1944', q: "What colour are Tomas's eyes, and since when?", a: ['Orange, since he was in 1881', 'Orange, since he came to 1944', 'Brown, they never changed', 'Orange, since 1923'] },
    { scene: 'sept-1944', q: 'Does Tomas have the silver whistle on him right now?', a: ['Yes', 'No, he already lost it', 'No, he never had one', 'No, Ilse has it'] },
    { scene: 'sept-1944', q: 'Why did they adopt the puppies?', a: ['Their owner died when the pump house exploded', 'They were a gift from Ren', 'Tomas bought them at the market', 'They were found on a boat'] },
    { scene: 'sept-1944', q: 'What first set off the chain of events that left the puppies ownerless?', a: ['Tomas loosening a valve in 1881', 'An accident at the bakery in 1944', "Ren's lamp oil in 1881", 'Nobody could know'] },
    { scene: 'sept-1944', q: 'What does Ilse think caused the explosion?', a: ['She does not know, and believes Tomas does not know either', 'She knows Tomas caused it', 'She suspects Tomas is lying', 'She blames Dr. Halloran'] },
    { scene: 'sept-1944', q: 'Could Tomas pull a ferry token from Ren out of his pocket in this scene?', a: ['No, he has not received it yet', 'Yes, he got it in 1902', 'Yes, he got it in 1881', 'No, he lost it in the lake'] },
    { scene: 'jan-1902', q: 'Could Tomas be wearing his green velvet hat in this scene?', a: ['Yes, he already owns it', 'No, he only buys it decades later', 'No, he lost it', 'No, it belongs to Ilse'] },
    { scene: 'jan-1902', q: "What colour are Tomas's eyes?", a: ['Orange', 'Brown', 'They change in this scene', 'Green'] },
    { scene: 'jan-1902', q: 'Does Tomas already know the puppies Pip and Bramble?', a: ['Yes, he has already adopted them', 'No, that is still ahead of him', 'No, only Ilse knows them', 'Yes, he met them in 1881'] },
    { scene: 'jan-1902', q: 'Ren asks, without being told anything: "How are Pip and Bramble?" Does that fit?', a: ['No, Ren has no way to know about them', 'Yes, Tomas introduced them in 1881', 'Yes, Ren owned them first', 'Yes, everyone in Lake Bay knows them'] },
    { scene: 'jan-1902', q: 'Does Tomas have the silver whistle now?', a: ['No, he just lost it', 'Yes, he is holding it', 'No, he has not been given it yet', 'No, he left it in 1944'] },
    { scene: 'jan-1902', q: 'Has Tomas met Ren before this scene?', a: ['Yes, in 1881', 'No, this is their first meeting', 'Yes, in 1923', 'Yes, in 1944'] },
    { scene: 'may-1923', q: "What colour are Tomas's eyes in this flashback?", a: ['Brown', 'Orange', 'Green', 'One brown, one orange'] },
    { scene: 'may-1923', q: "What is Tomas's job here?", a: ['Boat mechanic', 'None, he quit', 'Ferryman', 'Lamp maker'] },
    { scene: 'may-1923', q: 'Does Tomas know who Ren is?', a: ['No, not yet', 'Yes, they met in 1881', 'Yes, they met in 1902', 'Yes, Ren is his neighbour'] },
    { scene: 'may-1923', q: 'Could Tomas blow the silver whistle here?', a: ['No, he does not have it yet', 'Yes, he has carried it since 1881', 'No, he lost it in 1902', 'Yes, he was born with it in the family'] },
    { scene: 'july-1923', q: "What colour are Tomas's eyes?", a: ['Orange', 'Brown', 'Green', 'They have changed back to brown'] },
    { scene: 'july-1923', q: 'Could Tomas be wearing the green velvet hat?', a: ['No, he does not own it yet', 'Yes, he owns it', 'No, he lost it', 'Yes, Ren gave it to him'] },
    { scene: 'july-1923', q: 'Does Tomas have the silver whistle with him?', a: ['Yes', 'No, he lost it in 1902', 'No, he gets it later', 'No, Ilse took it'] },
    { scene: 'july-1923', q: 'Does Tomas own the puppies yet?', a: ['No', 'Yes, he adopted them', 'Yes, but they are with Ilse', 'Yes, Ren gave them to him'] },
];
