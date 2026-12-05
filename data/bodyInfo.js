/**
 * descriptive text for the fly-mode info cards; the numbers shown on the
 * cards come from BODIES in bodies.js, this file only adds a label and a
 * one-line summary for each body. the label has two parts: a designation (a
 * planet's place from the Sun, a dwarf planet's region, or a moon's IAU numeral,
 * numbered in order of discovery) and the kind of world it is
 */
export const BODY_INFO = {
    sun: {
        designation: 'Sol',
        kind: 'Yellow dwarf star',
        blurb: 'A G-type main-sequence star holding about 99.8% of the Solar System’s mass.',
    },
    mercury: {
        designation: '1st from the Sun',
        kind: 'Terrestrial planet',
        blurb: 'The smallest planet and the closest to the Sun, with almost no atmosphere to hold in heat.',
    },
    venus: {
        designation: '2nd from the Sun',
        kind: 'Terrestrial planet',
        blurb: 'Wrapped in thick carbon-dioxide clouds, it is the hottest planet and spins backwards.',
    },
    earth: {
        designation: '3rd from the Sun',
        kind: 'Terrestrial planet',
        blurb: 'The only world known to host life, with liquid water covering about 71% of its surface.',
    },
    mars: {
        designation: '4th from the Sun',
        kind: 'Terrestrial planet',
        blurb: 'A cold desert world and home to Olympus Mons, the tallest volcano in the Solar System.',
    },
    jupiter: {
        designation: '5th from the Sun',
        kind: 'Gas giant',
        blurb: 'The largest planet; its Great Red Spot is a storm wider than Earth.',
    },
    saturn: {
        designation: '6th from the Sun',
        kind: 'Gas giant',
        blurb: 'Known for its bright rings, which are made mostly of chunks of water ice.',
    },
    uranus: {
        designation: '7th from the Sun',
        kind: 'Ice giant',
        blurb: 'Tipped on its side, it rolls around the Sun with an axial tilt of about 98°.',
    },
    neptune: {
        designation: '8th from the Sun',
        kind: 'Ice giant',
        blurb: 'The farthest planet from the Sun, with the fastest winds measured in the Solar System.',
    },
    ceres: {
        designation: 'Asteroid belt',
        kind: 'Dwarf planet',
        blurb: 'The largest object in the asteroid belt between Mars and Jupiter.',
    },
    pluto: {
        designation: 'Kuiper belt',
        kind: 'Dwarf planet',
        blurb: 'A Kuiper Belt world with a vast, heart-shaped plain of nitrogen ice.',
    },
    haumea: {
        designation: 'Kuiper belt',
        kind: 'Dwarf planet',
        blurb: 'Spins so fast, about once every four hours, that it is stretched into an egg shape.',
    },
    makemake: {
        designation: 'Kuiper belt',
        kind: 'Dwarf planet',
        blurb: 'A bright, reddish Kuiper Belt world discovered in 2005.',
    },
    eris: {
        designation: 'Scattered disc',
        kind: 'Dwarf planet',
        blurb: 'One of the most massive dwarf planets; its discovery led to Pluto being reclassified.',
    },
    orcus: {
        designation: 'Kuiper belt',
        kind: 'Likely dwarf planet',
        blurb: 'Pluto’s mirror image: it circles the Sun in step with Pluto, always on the opposite side, and is locked face to face with its large moon Vanth.',
    },
    quaoar: {
        designation: 'Kuiper belt',
        kind: 'Likely dwarf planet',
        blurb: 'Has a ring that lies far outside the distance where rings should clump together into moons, which puzzles astronomers.',
    },
    gonggong: {
        designation: 'Scattered disc',
        kind: 'Likely dwarf planet',
        blurb: 'One of the reddest large worlds known. Its colour probably comes from methane ice, altered over ages by sunlight and cosmic rays.',
    },
    sedna: {
        designation: 'Detached object',
        kind: 'Likely dwarf planet',
        blurb: 'Never comes closer than 76 AU and swings out to about 1,000 AU, taking over 11,000 years per orbit. Its next closest approach is in 2076.',
    },

    // moons
    moon: {
        designation: 'Earth I',
        kind: 'Rocky moon',
        blurb: 'Earth’s only natural satellite, probably formed from debris after a Mars-sized body struck the young Earth.',
    },
    phobos: {
        designation: 'Mars I',
        kind: 'Irregular moon',
        blurb: 'The larger of Mars’s two small moons. It is slowly spiralling inward and will break apart within about 50 million years.',
    },
    deimos: {
        designation: 'Mars II',
        kind: 'Irregular moon',
        blurb: 'Mars’s smaller, outer moon, a lumpy body only about 12 km across.',
    },
    io: {
        designation: 'Jupiter I',
        kind: 'Volcanic moon',
        blurb: 'The most volcanically active body in the Solar System, heated from inside by tides raised by Jupiter.',
    },
    europa: {
        designation: 'Jupiter II',
        kind: 'Ocean moon',
        blurb: 'Its icy crust hides a global saltwater ocean, one of the best places to look for life beyond Earth.',
    },
    ganymede: {
        designation: 'Jupiter III',
        kind: 'Largest moon',
        blurb: 'The largest moon in the Solar System, bigger than Mercury and the only moon with its own magnetic field.',
    },
    callisto: {
        designation: 'Jupiter IV',
        kind: 'Cratered moon',
        blurb: 'One of the most heavily cratered surfaces in the Solar System, largely unchanged for billions of years.',
    },
    mimas: {
        designation: 'Saturn I',
        kind: 'Cratered moon',
        blurb: 'A small icy moon whose crater Herschel is about a third as wide as the moon itself.',
    },
    enceladus: {
        designation: 'Saturn II',
        kind: 'Ice moon',
        blurb: 'Geysers at its south pole spray water from an ocean beneath the ice, feeding Saturn’s E ring.',
    },
    tethys: {
        designation: 'Saturn III',
        kind: 'Ice moon',
        blurb: 'An icy moon cut by Ithaca Chasma, a canyon running about three-quarters of the way around it.',
    },
    dione: {
        designation: 'Saturn IV',
        kind: 'Ice moon',
        blurb: 'An icy moon streaked with bright ice cliffs, sharing its orbit with two tiny trojan moons.',
    },
    rhea: {
        designation: 'Saturn V',
        kind: 'Ice moon',
        blurb: 'Saturn’s second-largest moon, a cold, cratered ball made mostly of water ice.',
    },
    titan: {
        designation: 'Saturn VI',
        kind: 'Hazy moon',
        blurb: 'The only moon with a thick atmosphere, and the only other world known to have surface lakes, of liquid methane.',
    },
    hyperion: {
        designation: 'Saturn VII',
        kind: 'Tumbling moon',
        blurb: 'A porous, sponge-like moon, lumpy rather than round, that tumbles chaotically instead of keeping one face to Saturn.',
    },
    iapetus: {
        designation: 'Saturn VIII',
        kind: 'Two-toned moon',
        blurb: 'Two-toned: one hemisphere is as dark as coal, the other as bright as snow.',
    },
    miranda: {
        designation: 'Uranus V',
        kind: 'Patchwork moon',
        blurb: 'A patchwork of giant cliffs and grooves, including Verona Rupes, possibly the tallest cliff in the Solar System.',
    },
    ariel: {
        designation: 'Uranus I',
        kind: 'Ice moon',
        blurb: 'The brightest of Uranus’s major moons, with a young surface cut by long canyons.',
    },
    umbriel: {
        designation: 'Uranus II',
        kind: 'Dark moon',
        blurb: 'The darkest of Uranus’s major moons, old and heavily cratered.',
    },
    titania: {
        designation: 'Uranus III',
        kind: 'Ice moon',
        blurb: 'Uranus’s largest moon, scarred by huge fault valleys.',
    },
    oberon: {
        designation: 'Uranus IV',
        kind: 'Cratered moon',
        blurb: 'The outermost of Uranus’s major moons: old, icy and heavily cratered.',
    },
    triton: {
        designation: 'Neptune I',
        kind: 'Captured moon',
        blurb: 'Orbits backwards, a sign it is a captured Kuiper belt object. Geysers of nitrogen erupt from its surface.',
    },
    vanth: {
        designation: 'Orcus I',
        kind: 'Binary partner',
        blurb: 'Large enough that Orcus and Vanth circle a point between them, each keeping the same face turned to the other.',
    },
    weywot: {
        designation: 'Quaoar I',
        kind: 'Small moon',
        blurb: 'A small moon about 200 km across, named after the son of the Tongva creator god Quaoar.',
    },
    xiangliu: {
        designation: 'Gonggong I',
        kind: 'Small moon',
        blurb: 'Named after the nine-headed serpent that served the Chinese water god Gonggong.',
    },
    charon: {
        designation: 'Pluto I',
        kind: 'Binary partner',
        blurb: 'So large next to Pluto that the two orbit a point in the empty space between them.',
    },
};
