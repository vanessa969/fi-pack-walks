/**
 * Fi Pack Walks — walker sign-up site (Google Apps Script web app)
 *
 * What it does
 *   - Serves the landing page (Index.html) at the web app URL.
 *   - Saves every sign-up, with the signed waiver, to a Google Sheet.
 *   - Emails each walker a confirmation with their walk's details and a calendar link.
 *
 * One-time setup (in the Apps Script editor)
 *   1. Paste Code.gs, Index.html and Hero.html into a new project (File > New > HTML file for the .html ones).
 *   2. Run setup() once and approve the permissions prompt. It checks the sign-up sheet (CONFIG.SHEET_ID) and logs its link.
 *   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *      The URL it gives you is the sign-up link for the email, in-app card and social posts.
 *
 * Editing walks later: change WALKS below, save, then Deploy > Manage deployments > edit > Version: New version.
 */

const CONFIG = {
  EVENT_NAME: 'Fi Pack Walks',
  EVENT_DATE: '2027-01-09',            // Saturday, January 9, 2027
  EVENT_DATE_LABEL: 'Saturday, January 9',
  SENDER_NAME: 'Fi Pack Walks',
  REPLY_TO: '',                         // optional: e.g. a shared team inbox. Blank = replies go to the script owner.
  WAIVER_VERSION: '2026-12-17',   // bump this whenever the waiver text in Index.html changes
  SHEET_ID: '1I9cwtVAiIUuBdyHay6VvQXovlJ-eMWDHp0B2sSRebH4', // "Fi Pack Walks — Sign-ups" in Drive
  SHEET_NAME: 'Sign-ups',
};

// Every walk on the page. status: 'confirmed' shows the address; 'tbc' shows "exact spot coming soon".
// start/end are local 24h times in the walk's own time zone.
const WALKS = [
  { id: 'sanjuan', city: 'San Juan', state: 'PR', host: 'Ana', handle: 'dogmomsofpr', handle2: 'rocco_adventures', dogs: 'Rocco',
    tagline: 'River views, island breeze',
    blurb: 'Las Motherpuppers of PR and Rocco lead the only island walk of the day, along the shady Río Bayamón trail with benches for water breaks.',
    tags: ['About 1 hour', 'Riverside trail', 'Small group'],
    place: 'Parque Lineal Río Bayamón (La Cambija)', address: 'Parque Lineal Río Bayamón, La Cambija parking lot, Bayamón, PR',
    meet: 'Meet under the gazebo in the parking lot at 7:00 AM. We start walking around 7:30, before the heat.', after: 'Coffee and lemonade in the lot when you finish.',
    notes: ['Free parking'], tz: 'America/Puerto_Rico', start: '07:00', end: '08:30', status: 'confirmed' },
  { id: 'orlando', city: 'Orlando', state: 'FL', host: 'Angie', handle: 'obiandendor', handle2: 'centralfldogmoms', dogs: 'Obi & Endor',
    tagline: 'Two pups, one shady greenway',
    blurb: 'Obi and Endor take the pack out along the Little Econ trail at Jay Blanchard Park. Flat, easy and friendly for first-timers.',
    tags: ['About 1 hour', 'Paved and flat', 'Good for first-timers'],
    place: 'Jay Blanchard Park', address: '2451 N Dean Rd, Orlando, FL 32817',
    meet: 'Meet by the big building between the tennis courts.', after: '',
    notes: ['Lots of parking'], tz: 'America/New_York', start: '11:00', end: '12:00', status: 'confirmed' },
  { id: 'tampa', city: 'Tampa', state: 'FL', host: 'Makenzie', handle: 'downtown_finn', dogs: 'Finley & Fletcher',
    tagline: 'Shops, donuts and the bay',
    blurb: 'Finley and Fletcher walk you from Hyde Park Village down to Bayshore Boulevard for water views, then loop back past Salty Donut and Buddy Brew.',
    tags: ['About 1 hour', 'Sidewalks', 'Bay views'],
    place: 'Hyde Park Village', address: 'Hyde Park Village, Tampa, FL 33606',
    meet: 'Meet at the fountain.', after: 'Stick around to shop or grab a coffee in the Village.',
    notes: ['Free parking in the 3 Hyde Park garages'], tz: 'America/New_York', start: '10:00', end: '11:00', status: 'confirmed' },
  { id: 'carmel', city: 'Westfield', state: 'IN', host: 'Clare', handle: 'indie.theminiaussie', handle2: 'unoandindy', dogs: 'Indie',
    tagline: 'Walk first, then off-leash play',
    blurb: 'Indie the mini Aussie starts the pack at Crate Escapes, a dog park bar. Walk a paved loop where you pick your distance, from 1 to 3 miles, then come back for off-leash play and a drink.',
    tags: ['1 to 3 miles', 'Paved path', 'Dog park bar'],
    place: 'Crate Escapes Dog Park + Bar', address: 'Crate Escapes, 18595 Carousel Ln, Westfield, IN 46074',
    meet: 'Meet in front of Crate Escapes. The walk starts and ends here.', after: 'Hang out at Crate Escapes: dog park for them, drinks for you.',
    notes: ['Co-hosted by Sandra (@unoandindy)', 'Dogs need vaccines registered with Crate Escapes, online beforehand or at the front desk', 'Crate Escapes day pass is $15, plus a bar discount for walkers', 'Free parking in the Crate Escapes lot, just south of Grand Park',
      'Off-leash play after the walk is optional and follows Crate Escapes\' park rules'],
    tz: 'America/Indiana/Indianapolis', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'denver', city: 'Denver', state: 'CO', host: 'Courtney', handle: 'atticustheshep', dogs: 'Atticus',
    tagline: 'Skyline on one side, mountains on the other',
    blurb: "Atticus leads a full lap of Sloan's Lake, Denver's biggest, with downtown and Front Range views the whole way around.",
    tags: ['2.7 mile loop', 'Paved and flat', 'Mountain views'],
    place: "Sloan's Lake Park", address: "Sloan's Lake Park, Denver, CO 80212",
    meet: 'Meet in the grass next to the lake at 17th Ave & Meade St. Quick intros, then we head out.', after: 'Coffee at Moonflower before or after the walk. They know we are coming!',
    notes: ['Parking in the lot and the neighborhood', 'Rain, snow or shine'], tz: 'America/Denver', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'cosprings', city: 'Colorado Springs', state: 'CO', host: 'Katie', handle: 'beeingsquid', dogs: 'Squid',
    tagline: 'Red Rock Canyon featuring Pikes Peak',
    blurb: 'Squid takes the pack through red sandstone fins with Pikes Peak in view. The most rugged walk of the day, and the prettiest.',
    tags: ['About 2 miles', 'Dirt trail', 'Some hills'],
    place: 'Red Rock Canyon Open Space', address: 'Red Rock Canyon Open Space, 3615 W High St, Colorado Springs, CO 80904',
    meet: 'Meet at the main parking lot.', after: 'Coffee or brews after for anyone who wants.',
    notes: ['Big main lot plus 2 smaller lots', 'Dress for cold and snow', 'Cell signal can be spotty'], tz: 'America/Denver', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'slc', city: 'Salt Lake City', state: 'UT', host: 'Anna', handle: 'oliver.in.the.wild', dogs: 'Oliver',
    tagline: 'Wasatch views, easy loop',
    blurb: 'Oliver, an outdoorsy pup, keeps it chill with a loop around Sugar House Park and a full view of the snowy Wasatch.',
    tags: ['Under 1 hour', 'Paved loop', 'Mountain views'],
    place: "Sugar House Park, Parley's Creek Pavilion", address: "Parley's Creek Pavilion, 2100 S 1300 E, Salt Lake City, UT 84106",
    meet: "Meet at Parley's Creek Pavilion. Look for the Fi setup.", after: '',
    notes: ['Free parking inside the park'], tz: 'America/Denver', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'brooklyn', city: 'Brooklyn', state: 'NY', host: 'Taryn', handle: 'remyfrombk', dogs: 'Remy',
    tagline: 'A very Williamsburg walk',
    blurb: "Remy shows you his neighborhood with a full loop of McCarren Park, where Williamsburg meets Greenpoint. Expect lots of fellow dogs.",
    tags: ['About 1 hour', 'City park', 'Busy and social'],
    place: 'McCarren Park', address: 'McCarren Park, N 12th St & Bedford Ave, Brooklyn, NY',
    meet: 'Meet at the N 12th St & Bedford Ave entrance.', after: 'Stick around for coffee nearby after the walk.',
    notes: ['Close to the L at Bedford Ave; street parking is tight', 'Busiest walk of the day, so reactive pups should follow the reactive plan closely or join as a buddy walk'], tz: 'America/New_York', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'la', city: 'Los Angeles', state: 'CA', host: 'Tanya', handle: 'brunothelabrodoodle', dogs: 'Bruno',
    tagline: 'Skyline views, new friends and happy pups',
    blurb: 'Bruno the labradoodle leads an easy loop through LA State Historic Park, with downtown views, open lawns and Chinatown nearby.',
    tags: ['About 1 hour', 'Flat paths', 'Skyline views'],
    place: 'Cargo Snack Shack, LA State Historic Park', address: 'Los Angeles State Historic Park, 1279 N Spring St, Los Angeles, CA 90012',
    meet: 'Meet near Cargo Snack Shack, inside the park.', after: 'Casual coffee and snacks nearby after the walk.',
    notes: ['Parking is limited, so arrive early or take the Metro to Chinatown station'], tz: 'America/Los_Angeles', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'longbeach', city: 'Long Beach', state: 'CA', host: 'Roshni', handle: 'pepperoflongbeach', dogs: 'Pepper',
    tagline: 'Marina to the beach path',
    blurb: 'Pepper takes the pack along the waterfront, past the marina and onto the beach path. Sea breeze guaranteed.',
    tags: ['About 1 hour', 'Waterfront path', 'Ocean views'],
    place: 'Seaside Dog Zone', address: 'Seaside Dog Zone, 450 E Seaside Way, Long Beach, CA 90802',
    meet: 'Meet in front of Seaside Dog Zone.', after: '',
    notes: ['Street parking on Ocean Blvd and Seaside Way'], tz: 'America/Los_Angeles', start: '12:00', end: '13:00', status: 'confirmed' },
  { id: 'orange', city: 'Orange County', state: 'CA', host: 'Brianna', handle: 'husky.namedbleu', dogs: 'Bleu',
    tagline: 'Canyon trails with a husky',
    blurb: 'Bleu the husky leads a loop through the rolling hills of Peters Canyon. Small group, real trail, big views.',
    tags: ['About 2 miles', 'Dirt trail', 'Small group'],
    place: 'Peters Canyon Regional Park', address: 'Peters Canyon Regional Park, Orange, CA 92869',
    meet: 'Meet at the main trailhead.', after: 'Coffee for anyone who wants.',
    notes: ['Paid parking, $5'], tz: 'America/Los_Angeles', start: '11:00', end: '12:00', status: 'confirmed' },
  { id: 'carlsbad', city: 'Carlsbad', state: 'CA', host: 'Kim', handle: 'pete_the_goldenboy', dogs: 'Pete',
    tagline: 'A lake loop with a golden boy',
    blurb: 'Pete the golden leads a lap of Lake Calavera on wide fire roads and boardwalks. Short, scenic and easy on paws.',
    tags: ['1.9 mile loop', 'About 45 min', 'Wide fire roads'],
    place: 'Lake Calavera Preserve', address: 'Lake Calavera Preserve, 4400 Tamarack Ave, Carlsbad, CA 92010',
    meet: 'Meet by the trailhead kiosk and restrooms next to the parking lot.', after: 'Coffee at The Naked Cafe in Carlsbad Village.',
    notes: ['Free parking, restrooms and water fountain at the trailhead'], tz: 'America/Los_Angeles', start: '12:00', end: '13:00', status: 'confirmed' },
];

// Sign-ups that aren't for a hosted walk. Both skip the waiver (no Fi event to attend) and collect city + ZIP as leads.
const NO_WALK = { id: 'buddy', city: 'Buddy walk', label: "No walk near me: I'll walk with a buddy" };
const REQUEST = { id: 'request', city: 'Walk request', label: 'Request a pack walk in my city next time' };
const HASHTAG = '#FiPackWalk';
const FI_HANDLE = '@fi.tracking';

const HEADERS = ['Timestamp', 'Type', 'Walk ID', 'City', 'First name', 'Last name', 'Email', 'Phone', 'Dog name(s)', 'Number of dogs',
  'Has a Fi collar', 'How they heard', 'Their city', 'Their ZIP', 'Wants to host', 'Waiver accepted', 'Waiver signature (typed name)',
  'Waiver version', 'Photo/video consent', 'Fi email consent', 'Confirmation sent'];

function doGet() {
  // The page is hosted on Cloudflare. If Index.html and Hero.html are also pasted into this project,
  // this URL serves the same page as a fallback; otherwise it just confirms the relay is up.
  try {
    const t = HtmlService.createTemplateFromFile('Index');
    t.walksJson = JSON.stringify(WALKS);
    t.waiverVersion = CONFIG.WAIVER_VERSION;
    t.hashtag = HASHTAG;
    return t.evaluate()
      .setTitle('Fi Pack Walks · Saturday, January 9')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (e) {
    return ContentService.createTextOutput('Fi Pack Walks sign-up relay is running.');
  }
}

// Two callers:
//  1. The Cloudflare Worker relays sign-ups as { secret, signup }. Set Script Properties > RELAY_SECRET to the Worker's secret.
//  2. The GitHub Pages site posts the sign-up itself (no secret). Throttled below so a bot can't flood the sheet or our email quota.
function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'Something went wrong. Please try again.' }); }
  if (body && body.secret !== undefined) {
    const secret = PropertiesService.getScriptProperties().getProperty('RELAY_SECRET');
    if (!secret || body.secret !== secret) return out({ ok: false, error: 'unauthorized' });
    return out(submitSignup(body.signup));
  }
  const busy = throttle_(body && body.email);
  if (busy) return out({ ok: false, error: busy });
  return out(submitSignup(body));
}

// Public sign-ups: at most one try per email every 20 seconds, and 40 sign-ups a minute overall.
function throttle_(email) {
  const cache = CacheService.getScriptCache();
  const key = 'e:' + String(email || '').trim().toLowerCase().slice(0, 120);
  if (cache.get(key)) return 'Hang on a few seconds and try again.';
  cache.put(key, '1', 20);
  const minute = 'm:' + Math.floor(Date.now() / 60000);
  const n = Number(cache.get(minute) || 0) + 1;
  cache.put(minute, String(n), 120);
  if (n > 40) return 'Lots of people are signing up right now. Please try again in a minute.';
  return '';
}

function include(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

// ---------- setup ----------

// Run once from the editor to approve permissions and check the sheet is reachable.
function setup() {
  const sh = sheet_();
  const head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (head.join('|') !== HEADERS.join('|')) throw new Error('Sign-ups headers do not match HEADERS in Code.gs.');
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('RELAY_SECRET')) props.setProperty('RELAY_SECRET', Utilities.getUuid() + Utilities.getUuid());
  Logger.log('Ready. Sign-ups go to: ' + sh.getParent().getUrl());
  Logger.log('RELAY_SECRET is set in Project Settings > Script Properties. Copy it into the Cloudflare Worker.');
}

function sheet_() {
  const sh = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) throw new Error('No "' + CONFIG.SHEET_NAME + '" tab in the sign-up sheet.');
  return sh;
}

function submitSignup(d) {
  d = d || {};
  const clean = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 200);
  // Stop spreadsheet formula injection: text starting with = + - @ is stored as plain text.
  const safe = v => /^[=+\-@]/.test(v) ? "'" + v : v;

  if (clean(d.website)) return { ok: true }; // honeypot: bots fill hidden fields

  const first = clean(d.firstName, 60), last = clean(d.lastName, 60);
  const email = clean(d.email, 120).toLowerCase();
  const walkId = clean(d.walkId, 40);
  const signature = clean(d.signature, 120);
  const userCity = clean(d.userCity, 80), zip = clean(d.zip, 10);
  const walk = WALKS.find(w => w.id === walkId) || [NO_WALK, REQUEST].find(w => w.id === walkId) || null;
  const hosted = !!walk && walk !== NO_WALK && walk !== REQUEST;
  const type = !walk ? '' : hosted ? 'Walk sign-up' : walk === NO_WALK ? 'Buddy walk' : 'Walk request';

  if (!walk) return { ok: false, error: 'Please pick a walk.' };
  if (!first) return { ok: false, error: 'Please add your first name.' };
  if (hosted && !last) return { ok: false, error: 'Please add your last name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (!hosted && (!userCity || !/^\d{5}$/.test(zip))) return { ok: false, error: 'Please add your city and 5-digit ZIP code.' };
  if (hosted && d.waiver !== true) return { ok: false, error: 'Please read and accept the waiver to join a walk.' };
  if (hosted && !signature) return { ok: false, error: 'Please type your full name to sign the waiver.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet_();
    const rows = sh.getLastRow() > 1 ? sh.getRange(2, 3, sh.getLastRow() - 1, 5).getValues() : [];
    const dupe = rows.some(r => r[0] === walk.id && String(r[4]).toLowerCase() === email);
    if (dupe) return { ok: true, duplicate: true, walk: publicWalk_(walk) };

    sh.appendRow([
      new Date(), type, walk.id, walk.city, safe(first), safe(last), safe(email), safe(clean(d.phone, 30)),
      safe(clean(d.dogNames, 120)), clean(d.dogCount, 5), clean(d.hasFi, 20), safe(clean(d.heard, 60)),
      safe(userCity), "'" + zip, d.host === true ? 'Yes' : 'No',
      hosted ? 'Yes' : 'n/a', hosted ? safe(signature) : '', hosted ? CONFIG.WAIVER_VERSION : '',
      d.media === true ? 'Yes' : 'No', 'Yes (sign-up notice)', '',
    ]);
    const row = sh.getLastRow();
    let sent = 'No';
    try { sendConfirmation_(email, first, walk, userCity); sent = 'Yes'; } catch (e) { sent = 'Failed: ' + e.message; }
    sh.getRange(row, HEADERS.length).setValue(sent);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, walk: publicWalk_(walk) };
}

function publicWalk_(w) {
  return { id: w.id, city: w.city, place: w.place || '', address: w.address || '' };
}

// ---------- confirmation email ----------

function calendarLink_(w) {
  const day = CONFIG.EVENT_DATE.replace(/-/g, '');
  const p = {
    action: 'TEMPLATE',
    text: 'Fi Pack Walk · ' + w.city,
    dates: day + 'T' + w.start.replace(':', '') + '00/' + day + 'T' + w.end.replace(':', '') + '00',
    ctz: w.tz,
    location: w.address,
    details: 'Hosted by ' + w.host + ' (@' + w.handle + ') and ' + w.dogs + '. ' + w.meet,
  };
  return 'https://calendar.google.com/calendar/render?' +
    Object.keys(p).map(k => k + '=' + encodeURIComponent(p[k])).join('&');
}

function time12_(t) {
  const [h, m] = t.split(':').map(Number);
  return ((h % 12) || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function sendConfirmation_(email, first, w, userCity) {
  let subject, html;
  if (w.id === NO_WALK.id) {
    subject = "You're in: your buddy walk on January 9";
    html = '<p>Hi ' + esc_(first) + ',</p>' +
      "<p>You're part of the pack! On <b>Saturday, January 9</b>, a dozen cities are walking together, and now you are too. " +
      'Grab a buddy (two-legged or four) and head out for a walk wherever you are.</p>' +
      '<p><b>Then post it with ' + HASHTAG + ' and tag ' + FI_HANDLE + '</b> so we can add your pack to the national recap. ' +
      "You'll get our thank-you coupon by email after the walk.</p>" +
      "<p>We've also noted " + esc_(userCity) + " as a city that wants its own walk. We'll let you know when one is coming.</p>" +
      '<p>Happy walking,<br>The Fi Pack</p>';
  } else if (w.id === REQUEST.id) {
    subject = "We heard you: a Fi Pack Walk for " + userCity;
    html = '<p>Hi ' + esc_(first) + ',</p>' +
      '<p>Thanks for asking for a Fi Pack Walk in <b>' + esc_(userCity) + "</b>. Every request counts toward where we walk next, " +
      "and you'll be the first to know when one is on the calendar near you.</p>" +
      '<p>Want it sooner? Get your friends to request ' + esc_(userCity) + ' too, or walk with a buddy on Saturday, January 9 and post it with ' + HASHTAG + ' (tag ' + FI_HANDLE + ').</p>' +
      '<p>Happy walking,<br>The Fi Pack</p>';
  } else {
    const when = CONFIG.EVENT_DATE_LABEL + ', ' + time12_(w.start) + ' to ' + time12_(w.end) + ' local time';
    const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(w.address);
    subject = "You're in: Fi Pack Walk in " + w.city + ' on January 9';
    html = '<p>Hi ' + esc_(first) + ',</p>' +
      "<p>You're signed up for the <b>Fi Pack Walk in " + esc_(w.city) + '</b>. Here are the details:</p>' +
      '<p><b>When:</b> ' + esc_(when) + '<br>' +
      '<b>Where:</b> ' + esc_(w.place) + (w.status === 'tbc' ? ' (exact meet spot coming soon)' : '') +
      '<br>' + esc_(w.meet) + '<br>' +
      '<b>Host:</b> ' + esc_(w.host) + ' (@' + esc_(w.handle) + ') with ' + esc_(w.dogs) + '</p>' +
      '<p><a href="' + maps + '">Open in Maps</a> &nbsp;·&nbsp; <a href="' + calendarLink_(w) + '">Add to Google Calendar</a></p>' +
      '<p>' + esc_(w.blurb) + (w.after ? ' <b>After the walk:</b> ' + esc_(w.after) : '') + '</p>' +
      (w.notes.length ? '<p><b>Good to know:</b><br>' + w.notes.map(esc_).join('<br>') + '</p>' : '') +
      '<p><b>Pack rules:</b> dogs on a standard leash the whole time (no retractables) and no on-leash greetings unless both owners say yes. ' +
      'Bring water and dress for the weather.</p>' +
      '<p><b>Reactive pup?</b> You are welcome. Check in with your host when you arrive, start about 5 minutes after the main pack, ' +
      'stay at least two leash lengths from other dogs, and tie something yellow on the leash so others know to give space. ' +
      'Step away or head home any time.</p>' +
      "<p>We'll be filming for a national recap, and you'll get a thank-you coupon by email after the walk. " +
      'Post your pack with ' + HASHTAG + ' and tag ' + FI_HANDLE + '.</p>' +
      '<p>See you out there,<br>The Fi Pack</p>';
  }
  const opts = { to: email, subject: subject, htmlBody: html, name: CONFIG.SENDER_NAME };
  if (CONFIG.REPLY_TO) opts.replyTo = CONFIG.REPLY_TO;
  MailApp.sendEmail(opts);
}

// ---------- handy for you ----------

/** Logs how many people have signed up for each walk. Run it from the editor anytime. */
// Run from the editor: sign-ups per walk, plus which cities people want a walk in next (buddy walkers and requests).
function countsByCity() {
  const sh = sheet_();
  const n = sh.getLastRow() - 1;
  const walks = {}, wanted = {};
  if (n > 0) sh.getRange(2, 1, n, HEADERS.length).getValues().forEach(r => {
    walks[r[3]] = (walks[r[3]] || 0) + 1;
    if (r[12]) { const c = String(r[12]).trim(); wanted[c] = (wanted[c] || 0) + 1; }
  });
  Logger.log('Sign-ups by walk: ' + JSON.stringify(walks, null, 2));
  Logger.log('Cities asking for a walk: ' + JSON.stringify(wanted, null, 2));
}
