const assert=require('node:assert/strict'),{calculateMoments}=require('./moment-dashboard.js');
const event=(Wagen,StartLokaal,EindeLokaal,BezetStatus=2,MeetingStatus=0)=>({Wagen,StartLokaal,EindeLokaal,BezetStatus,MeetingStatus});
const events=[
 event('A','2026-10-18T00:00:00','2026-10-20T00:00:00'),
 event('A','2026-10-19T09:00:00','2026-10-19T11:00:00'),
 event('B','2026-10-19T10:00:00','2026-10-19T12:00:00'),
 event('B','2026-10-26T09:00:00','2026-10-26T11:00:00',0),
 event('B','2026-10-26T09:00:00','2026-10-26T11:00:00',2,5),
 event('restricted','2026-10-19T00:00:00','2026-10-27T00:00:00')
];
const result=calculateMoments(events,['A','B'],'2026-10-19','2026-10-26',[1],['10:00','12:00']);
assert.equal(result.samples.length,4);
assert.equal(result.groups[0].occurrences,2);
assert.equal(result.groups[0].counts.get('A'),1);
assert.equal(result.groups[0].counts.get('B'),1);
assert.equal(result.groups[0].average,1);
assert.equal(result.groups[0].peak,2);
assert.equal(result.groups[1].counts.get('B'),0); // Einde 12:00 is exclusief.
assert.equal(result.groups[1].counts.get('A'),1);
assert.equal(result.samples[0].booked.length,2); // Overlap en uitgesloten wagen tellen niet extra.
const onlyA=calculateMoments(events,['A'],'2026-10-19','2026-10-26',[1],['10:00']);
assert.equal(onlyA.groups[0].average,.5);
assert.equal(onlyA.groups[0].peak,1);
assert.equal(calculateMoments(events,['A'],'2026-10-19','2026-10-19',[2],['10:00']).groups[0].average,null);
console.log('OK: meetmomenten, weekdagfrequentie, exacte grensuren, meerdaags, overlap, vrije/geannuleerde afspraken en onafhankelijke wagenselectie.');
