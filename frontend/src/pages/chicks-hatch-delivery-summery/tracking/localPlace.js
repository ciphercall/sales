// Bangla spellings for source boundary names missing their bilingual mapping.
const names = Object.fromEntries(
  `Adabor|আদাবর
Anowara|আনোয়ারা
Austagram|অষ্টগ্রাম
Badda|বাড্ডা
Baghai Chhari|বাঘাইছড়ি
Baghmara|বাগমারা
Bakalia|বাকলিয়া
Bakshiganj|বকশীগঞ্জ
Bangshal|বংশাল
Bayejid Bostami|বায়েজিদ বোস্তামী
Biman Bandar|বিমানবন্দর
Boalia|বোয়ালিয়া
Cantonment|ক্যান্টনমেন্ট
Chak Bazar|চকবাজার
Chandgaon|চান্দগাঁও
Chhagalnaiya|ছাগলনাইয়া
Chittagong Port|চট্টগ্রাম বন্দর
Chuadanga Sadar|চুয়াডাঙ্গা সদর
Comilla Adarsha Sadar|কুমিল্লা আদর্শ সদর
Comilla Sadar Dakshin|কুমিল্লা সদর দক্ষিণ
Companiganj|কোম্পানীগঞ্জ
Cox's Bazar Sadar|কক্সবাজার সদর
Dakshin Sunamganj|দক্ষিণ সুনামগঞ্জ
Dakshinkhan|দক্ষিণখান
Darus Salam|দারুস সালাম
Daulatpur|দৌলতপুর
Demra|ডেমরা
Dhanmondi|ধানমন্ডি
Double Mooring|ডবলমুরিং
Fulbari|ফুলবাড়ী
Fulgazi|ফুলগাজী
Gangni|গাংনী
Gazipur Sadar|গাজীপুর সদর
Gendaria|গেন্ডারিয়া
Golabganj|গোলাপগঞ্জ
Gulshan|গুলশান
Gurudaspur|গুরুদাসপুর
Hajiganj|হাজীগঞ্জ
Halishahar|হালিশহর
Hatiya|হাতিয়া
Hazaribagh|হাজারীবাগ
Jaintiapur|জৈন্তাপুর
Jatrabari|যাত্রাবাড়ী
Joypurhat Sadar|জয়পুরহাট সদর
Kabirhat|কবিরহাট
Kadamtali|কদমতলী
Kafrul|কাফরুল
Kalabagan|কলাবাগান
Kaliakair|কালিয়াকৈর
Kamalnagar|কমলনগর
Kamrangir Char|কামরাঙ্গীরচর
Kanthalia|কাঁঠালিয়া
Kawkhali|কাউখালী
Kawkhali (Betbunia)|কাউখালী (বেতবুনিয়া)
Khagrachhari Sadar|খাগড়াছড়ি সদর
Khalishpur|খালিশপুর
Khan Jahan Ali|খানজাহান আলী
Khilgaon|খিলগাঁও
Khilkhet|খিলক্ষেত
Khulna Sadar|খুলনা সদর
Khulshi|খুলশী
Kotwali|কোতোয়ালী
Lalbagh|লালবাগ
Lalmonirhat Sadar|লালমনিরহাট সদর
Mahadebpur|মহাদেবপুর
Manohardi|মনোহরদী
Manoharganj|মনোহরগঞ্জ
Matihar|মতিহার
Matlab Dakshin|মতলব দক্ষিণ
Maulvi Bazar Sadar|মৌলভীবাজার সদর
Meherpur Sadar|মেহেরপুর সদর
Mirpur|মিরপুর
Mohammadpur|মোহাম্মদপুর
Motijheel|মতিঝিল
Naniarchar|নানিয়ারচর
Narail Sadar|নড়াইল সদর
Narayanganj Sadar|নারায়ণগঞ্জ সদর
Netrokona Sadar|নেত্রকোণা সদর
New Market|নিউমার্কেট
Pahartali|পাহাড়তলী
Pallabi|পল্লবী
Paltan|পল্টন
Panchlaish|পাঁচলাইশ
Patenga|পতেঙ্গা
Rajpara|রাজপাড়া
Ramna|রমনা
Rampura|রামপুরা
Raumari|রৌমারী
Royganj|রায়গঞ্জ
Roypur|রায়পুর
Roypura|রায়পুরা
Sabujbagh|সবুজবাগ
Saghatta|সাঘাটা
Saltha|সালথা
Senbagh|সেনবাগ
Serajdikhan|সিরাজদিখান
Shah Ali|শাহ আলী
Shah Makhdum|শাহ মখদুম
Shahbagh|শাহবাগ
Shajahanpur|শাহজাহানপুর
Shariatpur Sadar|শরীয়তপুর সদর
Sher-e-bangla Nagar|শেরেবাংলা নগর
Shyampur|শ্যামপুর
Singra|সিংড়া
Sonadanga|সোনাডাঙ্গা
Sonatola|সোনাতলা
Sreepur|শ্রীপুর
Subarnachar|সুবর্ণচর
Sutrapur|সূত্রাপুর
Tejgaon|তেজগাঁও
Tejgaon Ind. Area|তেজগাঁও শিল্পাঞ্চল
Tentulia|তেঁতুলিয়া
Turag|তুরাগ
Uttar Khan|উত্তরখান
Uttara|উত্তরা
Zanjira|জাজিরা`
    .split("\n")
    .map((line) => line.split("|")),
);

export function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

export function lookupArea(areas, latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const area = areas.find(
    ({ bounds: [west, south, east, north], polygons }) =>
      longitude >= west &&
      longitude <= east &&
      latitude >= south &&
      latitude <= north &&
      polygons.some(
        ([outer, ...holes]) =>
          inRing(longitude, latitude, outer) &&
          !holes.some((ring) => inRing(longitude, latitude, ring)),
      ),
  );
  if (!area) return null;
  const name = area.bn || names[area.name];
  return name ? name : null;
}

let dataset;
export async function localPlace(latitude, longitude) {
  if (!dataset) {
    dataset = fetch(
      `${import.meta.env.BASE_URL}data/vehicle-areas/bangladesh.json`,
    )
      .then((response) => {
        if (!response.ok) throw new Error("Area data unavailable");
        return response.json();
      })
      .catch((error) => {
        dataset = null;
        throw error;
      });
  }
  const name = lookupArea(await dataset, latitude, longitude);
  if (!name) throw new Error("Area not covered");
  return `${name} (উপজেলা/থানা এলাকা)`;
}
