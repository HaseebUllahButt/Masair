// What the map calls a shop -> how it looks: which made-up names fit it and which goods stand inside.
export const GROUP = {
  restaurant: 'food', fast_food: 'food', cafe: 'tea', bakery: 'grocery', beverages: 'tea', supermarket: 'grocery', convenience: 'grocery', general: 'grocery', department_store: 'grocery', butcher: 'grocery',
  clothes: 'cloth', boutique: 'cloth', tailor: 'cloth', fabric: 'cloth', shoes: 'shoes', jewelry: 'jewel', bag: 'cloth', pharmacy: 'health', clinic: 'health', doctors: 'health', dentist: 'health', hospital: 'health', optician: 'health', chemist: 'health',
  mobile_phone: 'phone', electronics: 'phone', computer: 'phone', appliance: 'phone', music: 'phone', car: 'auto', car_repair: 'auto', car_parts: 'auto', motorcycle: 'auto', bicycle: 'auto', tyres: 'auto',
  furniture: 'home', houseware: 'home', hardware: 'home', interior_decoration: 'home', toys: 'home', paint: 'home', bank: 'bank', atm: 'bank', bureau_de_change: 'bank', hotel: 'hotel', hostel: 'hotel', guest_house: 'hotel', mall: 'office', travel_agency: 'office', courier: 'office', office: 'office', fuel: 'auto', yes: 'office',
};
export const groupOf = k => GROUP[k] ?? 'office';
export const signKey = n => String(n).trim().toLowerCase();
