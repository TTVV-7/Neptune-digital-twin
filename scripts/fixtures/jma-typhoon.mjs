// JMA's bosai typhoon data: targetTc.json, and a storm's specifications.json. Made up in its shape (the
// field names its own map page reads: a title row, then the analysis, advancedHours 0, and forecasts):
// JMA only serves a storm's file while it's active, and there's none on 2026-12-13.
export const JMA_TARGETS = [ { tropicalCyclone: 'TC2531', typhoonNumber: '2531', category: 'TY', issue: '2026-12-13T12:45:00+09:00' }, { tropicalCyclone: 'TC2532', typhoonNumber: 'C', category: 'TD', issue: '2026-12-13T12:45:00+09:00' } ];
export const JMA_SPECS = {
	TC2531: [
		{ part: 'title', typhoonNumber: '2531', name: { jp: 'フォンウォン', en: 'FUNG-WONG' }, category: { jp: '台風', en: 'TY' }, issue: { JST: '2026-12-13T12:45:00+09:00' } },
		{ part: { jp: '実況', en: 'Analysis' }, advancedHours: 0, validtime: { JST: '2026-12-13T12:00:00+09:00' }, category: { jp: '台風', en: 'TY' }, position: { deg: [ 14.2, 128.5 ] }, course: '西北西', speed: { 'km/h': '20' }, pressure: '950', maximumWind: { sustained: { 'm/s': '45', kt: '85' }, gust: { 'm/s': '60', kt: '120' } } },
		{ part: { jp: '予報', en: 'Forecast' }, advancedHours: 24, position: { deg: [ 15.5, 125.9 ] } },
	],
	TC2532: [
		{ part: 'title', typhoonNumber: 'C', category: { jp: '熱帯低気圧', en: 'TD' } },
		{ part: { en: 'Analysis' }, advancedHours: 0, category: { en: 'TD' }, position: { deg: [ 9.1, 112.4 ] }, course: '不定', speed: { note: { jp: 'ほとんど停滞' } }, pressure: '1004', maximumWind: { sustained: { 'm/s': '15' } } },
	],
};
