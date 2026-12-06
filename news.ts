// The Sunday Ledger — news data for Sunday 6 December 2026.
// Every item below was reported on Sunday 6 December 2026 (or on the
// Saturday night running into it) by the wire services and outlets
// named in SOURCES. Headlines are written for this page; the facts
// are as reported.

export interface MainStory {
  dateline: string;
  headline: string;
  body: string;
}

export interface Brief {
  time: string;
  place: string;
  text: string;
}

export const PAPER_NAME = "THE SUNDAY LEDGER";
export const DATE_LINE = "SUNDAY 6 DECEMBER 2026";
export const EDITION_LINE = "THE WORLD IN ONE PAGE - 33 STORIES FROM ONE DAY";
export const STORY_COUNT_LINE = "VOL. I - NO. 6 - PRICE: ONE DAY OF NEWS";

export const LEAD: MainStory = {
  dateline: "STRAIT OF HORMUZ",
  headline: "FIVE TANKERS ABLAZE IN THE STRAIT OF HORMUZ, IRAN SAYS",
  body:
    "Iran's Revolutionary Guard said five tankers caught fire in the " +
    "strait, and an Indian tanker with 33 sailors was hit by a " +
    "projectile off the Emirates, with no casualties. Strait traffic " +
    "was already at 40 per cent of normal.",
};

export const MAINS: MainStory[] = [
  {
    dateline: "REKO DIQ, PAKISTAN",
    headline: "EIGHT HOSTAGES KILLED IN RAID ON BARRICK MINE CAMP",
    body:
      "Baloch militants stormed the camp at the Reko Diq copper-gold " +
      "mine. All seven attackers died, but eight workers were killed: " +
      "an Australian, two South Africans, five Pakistanis.",
  },
  {
    dateline: "FORT HOOD, TEXAS",
    headline: "HASAN EXECUTED BY FIRING SQUAD, FIRST SINCE 1961",
    body:
      "A US Army firing squad executed the former major who killed 13 " +
      "at Fort Hood in 2009. The Supreme Court refused a last appeal " +
      "minutes before. It is the first US military execution in 65 years.",
  },
  {
    dateline: "KYIV",
    headline: "RUSSIAN STRIKES KILL 12; KANIV DAM A TARGET",
    body:
      "Russian drones and missiles struck regions across Ukraine " +
      "through the weekend, killing twelve. Kyiv said the Kaniv " +
      "hydroelectric dam on the Dnieper was a main target.",
  },
  {
    dateline: "JERUSALEM",
    headline: "EISENKOT MUST FORM A GOVERNMENT BY TONIGHT",
    body:
      "Former army chief Gadi Eisenkot has until Sunday night to form " +
      "a government, or Israel goes to elections. Ultra-Orthodox " +
      "leaders weigh his offer; army-service exemptions are the " +
      "sticking point.",
  },
  {
    dateline: "BANJUL",
    headline: "GAMBIA COUNTS MARBLES AS BARROW SEEKS THIRD TERM",
    body:
      "Gambians voted the old way, dropping glass marbles into drums. " +
      "Early results from Banjul put President Adama Barrow ahead of " +
      "Ousainou Darboe. The full count was due on Sunday.",
  },
  {
    dateline: "FUJIAN, CHINA",
    headline: "TUNNEL FIRE KILLS 26 AS BLAZE TRAPS A PASSENGER BUS",
    body:
      "A truck tyre caught fire just before midnight in the Jikeng " +
      "tunnel. Flames spread to its plastic cargo; thick smoke trapped " +
      "a bus behind the trailer. The driver was arrested.",
  },
];

export const BRIEFS: Brief[] = [
  { time: "00:40", place: "GAZA CITY", text: "Israel says a strike killed Hamas military chief Nafez Sabih; a hospital reports four dead in a home." },
  { time: "01:15", place: "GAZA", text: "Winter floods swamp tent camps: 20,000 tents flooded or damaged, a boy of five drowned." },
  { time: "01:50", place: "OFF OMAN", text: "US F-16 down near Hormuz; pilot ejected, rescued by an uncrewed drone boat. Friendly fire suspected." },
  { time: "02:20", place: "RIYADH", text: "Saudi defences down two Houthi drones aimed at Riyadh; Houthis threaten Aramco HQ." },
  { time: "02:45", place: "DOHA", text: "Saudi, Egyptian, Pakistani and Turkish foreign ministers meet in Doha on easing regional tensions." },
  { time: "03:10", place: "BEIRUT", text: "Hezbollah opens a campaign to defend its existence; Qassem vows more protests in Beirut." },
  { time: "03:35", place: "DAMASCUS", text: "Al-Sharaa says Syria awaits a new Israeli government for a security deal, on 1974 lines." },
  { time: "04:00", place: "UVIRA, DR CONGO", text: "Fighting nears Uvira a year after the Washington peace deal; families flee into Burundi." },
  { time: "04:25", place: "CARACAS", text: "Machado's convoy stoned on a basilica pilgrimage; no injuries, cars damaged." },
  { time: "04:50", place: "DAKAR", text: "President Faye visits families after the Bargny tragedy: some 200 dead on the sea route to Europe." },
  { time: "05:15", place: "THE CHANNEL", text: "Three migrants dead in two days in Channel crossings, among them a child." },
  { time: "05:40", place: "PAPUA", text: "Death toll from a week of violence in Indonesia's Papua province rises to 62, police say." },
  { time: "06:00", place: "EAST JAVA", text: "Three people die as a market building collapses in East Java, Indonesia." },
  { time: "06:20", place: "NAROOMA", text: "Surfer in his twenties killed by a shark at Handkerchief Beach, New South Wales." },
  { time: "06:40", place: "CANBERRA", text: "Meta deleted 1.5 million accounts in year one of Australia's under-16 social-media ban." },
  { time: "07:00", place: "KUALA LUMPUR", text: "Search for flight MH370 resumes, families say, twelve years after it vanished." },
  { time: "07:15", place: "LONDON", text: "MI6 chief Blaise Metreweli warns AI poses 'catastrophic' risks to cyber security." },
  { time: "07:30", place: "NEW DELHI", text: "Delimitation and women's quota bill clears India's Parliament; goes to the states." },
  { time: "07:45", place: "UNESCO", text: "India's mehndi joins UNESCO's heritage list, shared with 16 Arab countries." },
  { time: "08:00", place: "ABU DHABI", text: "Isack Hadjar takes maiden F1 pole for the Abu Dhabi finale, ahead of Verstappen." },
];

// The rail beside the lead story: shorter headlines from the same day.
export const RAIL: Brief[] = [
  { time: "", place: "SPACE", text: "Gaia releases a landmark map of some 2 billion stars." },
  { time: "", place: "VIGO", text: "Barcelona beat Celta 4-1; Raphinha brace widens La Liga lead." },
  { time: "", place: "JUPITER BOUND", text: "NASA's Europa Clipper buzzes Earth on its way to Jupiter." },
  { time: "", place: "LONDON", text: "UK weighs backing NATO downing Russian drones over Ukraine." },
  { time: "", place: "MOSCOW", text: "Lavrov: Russia will 'never' accept Ukraine in NATO." },
  { time: "", place: "SOUTH CHINA SEA", text: "China water-cannons a Philippine ship, Manila says." },
];

// Friday's closing figures, as published on Sunday morning.
export const MARKETS =
  "FRIDAY'S CLOSE: BRENT $91.63 - NASDAQ -2.37% - NIKKEI -2.70% - S&P 500 -1.47% - GOLD $3,783 - BITCOIN $43,793";

export const SOURCES =
  "REPORTED BY REUTERS, AP, AFP, AL JAZEERA, THE HINDU, THE GUARDIAN, ARAB NEWS AND ABC ON SUNDAY 6 DECEMBER 2026";
