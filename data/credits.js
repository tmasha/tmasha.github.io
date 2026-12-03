/**
 * where every texture in the solar system came from. this one list feeds the
 * credits page (credits.html) and CREDITS.md, which the build writes from it
 *
 * @typedef {Object} Credit
 * @property {string} body - what the map is of
 * @property {string} file - path under public/assets/maps/
 * @property {string} source - who made it
 * @property {string} licence - 'Public domain', 'CC0' or 'CC BY 4.0'
 * @property {string} [url] - where it was downloaded from
 * @property {string} [notes] - what was changed, and anything a viewer should know
 */

/** the full text of each licence that has one */
export const LICENCE_LINKS = {
	'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
	'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
};

export const LICENCES = {
	'Public domain': 'Free to use for any purpose. Most of these are the work of NASA, JPL or the USGS, whose work is not copyrighted.',
	'CC BY 4.0': 'Free to use, on condition that the creator is credited, as they are here.',
	'CC0': 'Dedicated to the public domain by its maker: free to use for any purpose.',
};

/** @type {{ group: string, items: Credit[] }[]} */
export const CREDITS = [
	{
		group: 'Sun, planets and dwarf planets',
		items: [
			{
				body: 'Sun', file: 'planets/sun.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_8k_sun.jpg',
			},
			{
				body: 'Mercury', file: 'planets/mercury.jpg',
				source: 'NASA / Johns Hopkins APL / Carnegie Institution of Washington (MESSENGER MDIS)', licence: 'Public domain',
				url: 'https://planetarymaps.usgs.gov/mosaic/Mercury_MESSENGER_MDIS_Basemap_MD3Color_Mosaic_Global_64ppd.tif',
				notes: 'Enhanced colour, from three of MESSENGER\'s filters. Small gaps at the poles are filled.',
			},
			{
				body: 'Venus', file: 'planets/venus.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_4k_venus_atmosphere.jpg',
				notes: 'The cloud tops, not the surface.',
			},
			{
				body: 'Earth', file: 'planets/earth.jpg',
				source: 'NASA Visible Earth (Blue Marble)', licence: 'Public domain',
				url: 'https://commons.wikimedia.org/wiki/File:Land_shallow_topo_2048.jpg',
			},
			{
				body: 'Earth at night', file: 'planets/earth-night.jpg',
				source: 'Data: Marc Imhoff, NASA GSFC, and Christopher Elvidge, NOAA NGDC (DMSP, 1994–1995). Image: Craig Mayhew and Robert Simmon, NASA GSFC', licence: 'Public domain',
				url: 'https://commons.wikimedia.org/wiki/File:Earth%27s_City_Lights_by_DMSP,_1994-1995_(large).jpg',
				notes: 'City lights only, separated from the land beneath and shown on the night side.',
			},
			{
				body: 'Mars', file: 'planets/mars.jpg',
				source: 'NASA / JPL / USGS (Viking MDIM 2.1)', licence: 'Public domain',
				url: 'https://commons.wikimedia.org/wiki/File:Mars_Viking_MDIM21_ClrMosaic_1km.jpg',
			},
			{
				body: 'Jupiter', file: 'planets/jupiter.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_8k_jupiter.jpg',
			},
			{
				body: 'Saturn', file: 'planets/saturn.jpg',
				source: 'TSPOfficialFiles (The Space Place), combining textures from OpenSpace, Solar System Scope and Celestia Motherlode', licence: 'CC0',
				url: 'https://commons.wikimedia.org/wiki/File:Saturn_Equirectangular_Texture_-_8192x4096.png',
				notes: 'Its maker dedicated it to the public domain. It builds on Solar System Scope textures (CC BY 4.0), credited here too.',
			},
			{
				body: 'Saturn\'s rings', file: 'planets/saturn-ring.png',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_8k_saturn_ring_alpha.png',
			},
			{
				body: 'Uranus', file: 'planets/uranus.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_2k_uranus.jpg',
			},
			{
				body: 'Neptune', file: 'planets/neptune.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_2k_neptune.jpg',
			},
			{
				body: 'Ceres', file: 'planets/ceres.jpg',
				source: 'NASA / JPL-Caltech / UCLA / MPS / DLR / IDA (Dawn Framing Camera), USGS', licence: 'Public domain',
				url: 'https://planetarymaps.usgs.gov/mosaic/Ceres_Dawn_FC_DLR_global_20ppd_Oct2015.tif',
				notes: 'Grayscale, lightly tinted. Small gaps near the poles are filled.',
			},
			{
				body: 'Pluto', file: 'planets/pluto.jpg',
				source: 'NASA / Johns Hopkins APL / Southwest Research Institute (New Horizons Ralph/MVIC)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/pluto-color-map',
				notes: 'The far south, in darkness during the 2015 flyby, is filled.',
			},
			{
				body: 'Haumea', file: 'planets/haumea.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://www.solarsystemscope.com/textures/',
				notes: 'Fictional: an artist\'s impression, since no spacecraft has visited Haumea.',
			},
			{
				body: 'Makemake', file: 'planets/makemake.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://www.solarsystemscope.com/textures/',
				notes: 'Fictional: an artist\'s impression, since no spacecraft has visited Makemake.',
			},
			{
				body: 'Eris', file: 'planets/eris.jpg',
				source: 'Solar System Scope', licence: 'CC BY 4.0',
				url: 'https://www.solarsystemscope.com/textures/',
				notes: 'Fictional: an artist\'s impression, since no spacecraft has visited Eris.',
			},
		],
	},
	{
		group: 'Moons',
		items: [
			{
				body: 'The Moon', file: 'moons/earth/moon.jpg',
				source: 'NASA\'s Scientific Visualization Studio (CGI Moon Kit): Ernie Wright and Noah Petro, from the Lunar Reconnaissance Orbiter Camera team\'s colour mosaic (Arizona State University)', licence: 'Public domain',
				url: 'https://svs.gsfc.nasa.gov/4720',
				notes: 'The 2025 colour map (lroc_color_16bit_srgb_4k.tif), reduced to 8-bit colour. The poles, beyond what the camera could see, were filled by NASA from laser altimeter brightness data. The 2019 map is kept in alt-maps/ in the repository.',
			},
			{
				body: 'Phobos', file: 'moons/mars/phobos.jpg',
				source: 'Phil Stooke, University of Western Ontario (Stooke Small Bodies Maps, NASA Planetary Data System), from Viking and Mars Express images, controlled by DLR', licence: 'Public domain',
				url: 'https://commons.wikimedia.org/wiki/File:Phobos_Viking_Mosaic_DLRcontrol_7200.jpg',
				notes: 'Grayscale, tinted and darkened towards Phobos\'s real colour. Archived by NASA\'s Planetary Data System; the USGS lists no use constraints. Phobos is not round, so a flat map wrapped on a sphere is only an approximation.',
			},
			{
				body: 'Deimos', file: 'moons/mars/deimos.jpg',
				source: 'NASA / JPL / Solar System Simulator (from Viking images)', licence: 'Public domain',
				url: 'https://science.nasa.gov/3d-resources/mars-deimos/',
				notes: 'Grayscale, tinted and darkened towards Deimos\'s real colour. Deimos is not round, so a flat map wrapped on a sphere is only an approximation.',
			},
			{
				body: 'Io', file: 'moons/jupiter/io.jpg',
				source: 'NASA / JPL / USGS (Galileo SSI and Voyager)', licence: 'Public domain',
				url: 'https://astrogeology.usgs.gov/search/map/io_voyager_galileo_ssi_global_mosaic_1km',
			},
			{
				body: 'Europa', file: 'moons/jupiter/europa.jpg',
				source: 'NASA / JPL / USGS (Voyager and Galileo SSI)', licence: 'Public domain',
				url: 'https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m',
				notes: 'Grayscale, lightly tinted. Polar gaps are filled.',
			},
			{
				body: 'Ganymede', file: 'moons/jupiter/ganymede.jpg',
				source: 'NASA / JPL / USGS (Voyager and Galileo SSI)', licence: 'Public domain',
				url: 'https://astrogeology.usgs.gov/search/map/ganymede_voyager_galileo_ssi_global_mosaic_1km',
				notes: 'Polar gaps are filled.',
			},
			{
				body: 'Callisto', file: 'moons/jupiter/callisto.jpg',
				source: 'NASA / JPL / USGS (Voyager and Galileo SSI)', licence: 'Public domain',
				url: 'https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km',
				notes: 'Grayscale, lightly tinted. Polar gaps are filled.',
			},
			{
				body: 'Mimas', file: 'moons/saturn/mimas.jpg',
				source: 'NASA / JPL-Caltech / Space Science Institute (Cassini)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/mimas-global-map-june-2017',
			},
			{
				body: 'Enceladus', file: 'moons/saturn/enceladus.jpg',
				source: 'NASA / JPL-Caltech / Space Science Institute / Lunar and Planetary Institute (Cassini)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/color-maps-of-enceladus-2014',
				notes: 'Enhanced colour, stretching into ultraviolet and infrared. A grayscale map (PIA12564) is kept in alt-maps/ in the repository.',
			},
			{
				body: 'Tethys', file: 'moons/saturn/tethys.jpg',
				source: 'NASA / JPL / Space Science Institute (Cassini)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/map-of-tethys-august-2010',
			},
			{
				body: 'Dione', file: 'moons/saturn/dione.jpg',
				source: 'NASA / JPL / Space Science Institute (Cassini)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/map-of-dione-may-2008',
				notes: 'Cropped from the published map (PIA08413) to the map itself.',
			},
			{
				body: 'Rhea', file: 'moons/saturn/rhea.jpg',
				source: 'NASA / JPL / Space Science Institute (Cassini)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/map-of-rhea-november-2009',
			},
			{
				body: 'Titan', file: 'moons/saturn/titan.jpg',
				source: 'NASA / JPL / Space Science Institute / USGS (Cassini ISS)', licence: 'Public domain',
				url: 'https://astrogeology.usgs.gov/search/map/titan_cassini_iss_global_mosaic_4005m',
				notes: 'The surface in near-infrared, seen through the haze; tinted orange.',
			},
			{
				body: 'Iapetus', file: 'moons/saturn/iapetus.jpg',
				source: 'NASA / JPL-Caltech / Space Science Institute / Lunar and Planetary Institute (Cassini)', licence: 'Public domain',
				url: 'https://science.nasa.gov/photojournal/color-maps-of-iapetus-2014',
				notes: 'Enhanced colour, stretching into ultraviolet and infrared. A grayscale map (PIA11116) is kept in alt-maps/ in the repository.',
			},
			{
				body: 'Miranda, Ariel, Umbriel, Titania and Oberon', file: 'moons/uranus/',
				source: 'Caltech / NASA JPL / USGS (Voyager 2), from JPL\'s Solar System Simulator', licence: 'Public domain',
				url: 'https://space.jpl.nasa.gov/tmaps/uranus.html',
				notes: 'Voyager 2 saw only the southern hemispheres in 1986. More than half of each map is filled, not real data.',
			},
			{
				body: 'Triton', file: 'moons/neptune/triton.jpg',
				source: 'NASA / JPL / USGS (Voyager 2)', licence: 'Public domain',
				url: 'https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m',
				notes: 'Desaturated. The unimaged northern hemisphere is filled.',
			},
			{
				body: 'Charon', file: 'moons/pluto/charon.jpg',
				source: 'NASA / Johns Hopkins APL / Southwest Research Institute (New Horizons), via the International Astronomical Union', licence: 'Public domain',
				url: 'https://commons.wikimedia.org/wiki/File:Charon_map_iau1803c.jpg',
				notes: 'The southern hemisphere, dark during the 2015 flyby, is filled.',
			},
		],
	},
];
