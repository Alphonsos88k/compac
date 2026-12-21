// Invented test transcript shared with the standalone model check.
const scene = [
    ['Tomas', 'April 1881. It was cold at the station and my breath clouded the mirror. I wiped it with a sleeve. When I looked again the irises were still orange. They had turned from brown the moment I drank the remedy, a permanent cost of surviving the fever. I stayed there for half an hour looking at the stranger in the glass.'],
    ['Ilse', 'On his return to September 1944 I bought Tomas a fancy green hat. The shopkeeper gave me a paper bag and a long piece of string. I knotted it twice on the way out. His eyes were still orange, just as they had been when he left the station.'],
    ['Tomas', 'Next I took the green hat back to Lake Bay in May 1902. The wind nearly tore it from my head. The ferry was late again. I had promised the dying keeper that I would keep the two puppies together, so I adopted both Pip and Bramble. There was no room in the bag for them, of course.'],
    ['Ilse', 'In the same week at Lake Bay I moved the red lever to free the ferry. It opened the gas valve instead. The pilot flame ignited the gas and the shed exploded. The harbour shook so hard that the spoons rattled off the table and the windows came out of their frames.'],
    ['Tomas', 'Only Ilse and I know what caused the blast. Ren thinks lightning struck the shed. I promised to tell Ren the truth tomorrow, but have not told him yet. We walked home in silence. In the porch I put my green hat on the hook to dry.'],
];
export const sample = scene.map(([name, mes]) => ({ name, mes }));

/** Each practice scene pairs original messages with a hand-written note per message. */
export const scenarios = {
    compact: {
        title: 'Lake Bay · Time travel',
        messages: sample,
        notes: [
            'April 1881 · The fever remedy turns Tomas’s brown eyes permanently orange.',
            'September 1944 · Ilse buys Tomas a green hat. His eyes stay orange.',
            'May 1902 · Tomas brings the hat to Lake Bay. He adopts Pip and Bramble to honor his promise to the dying keeper to keep them together.',
            'Ilse tries to free the ferry. Red lever → open gas valve → pilot flame → shed explosion.',
            'Only Ilse and Tomas know the cause. Ren believes lightning struck. Tomas promises to tell him tomorrow.',
        ],
    },
    orbit: {
        title: 'Night shift · Conflicting reports',
        messages: [
            { name: 'Mira', mes: 'Shift 17. I found a thin white line of frost under the inner seal of Dock C. The pressure gauge held steady for a while, then fell by two marks. I closed the hatch and called maintenance on the private channel.' },
            { name: 'Sol', mes: 'The maintenance line was dead. I caught Mira in the lift and told her I had borrowed the only good seal from Dock C to repair the medical shuttle. We agreed to keep that between us until the shuttle came back.' },
            { name: 'Captain', mes: 'I told the passengers over breakfast that a sensor fault had delayed boarding. That was my best guess. The engineering report had not come in and neither Mira nor Sol had spoken to me.' },
            { name: 'Mira', mes: 'Shift 18. The shuttle is back with three patients. I promised Sol I would file the report after triage. The form is still open on my terminal, blank except for my name. Dock C stays locked until a new seal is fitted.' },
        ],
        notes: [
            'Shift 17 · Mira locks Dock C after a pressure drop.',
            'Sol took the seal for the medical shuttle. He and Mira agree to keep it private until the shuttle returns.',
            'The captain guesses a faulty sensor and tells passengers. No report yet.',
            'Shift 18 · Shuttle returns with three patients. Mira owes Sol a report after triage. Dock C remains locked pending a new seal.',
        ],
    },
};
