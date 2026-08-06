// Haversine formula to compute distance in km between two lat/lng pairs
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = R * c;
  return Math.round(distanceKm * 100) / 100;
}

// Google Maps API integration to compute distance and duration
export async function calculateTripDistanceAndDuration(startLocation, endLocation) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (apiKey && startLocation.address && endLocation.address) {
    try {
      const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(
        startLocation.address
      )}&destinations=${encodeURIComponent(endLocation.address)}&key=${apiKey}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.status === 'OK' && data.rows?.[0]?.elements?.[0]?.status === 'OK') {
        const element = data.rows[0].elements[0];
        const distanceKm = element.distance.value / 1000;
        const durationMins = Math.round(element.duration.value / 60);
        return { distance: Math.round(distanceKm * 100) / 100, duration: durationMins };
      }
    } catch (error) {
      console.warn('Google Maps API fetch error, falling back to Haversine calculation:', error.message);
    }
  }

  // Fallback to Haversine calculation if coordinates exist
  if (startLocation.lat && startLocation.lng && endLocation.lat && endLocation.lng) {
    const dist = calculateHaversineDistance(
      startLocation.lat,
      startLocation.lng,
      endLocation.lat,
      endLocation.lng
    );
    const estimatedMins = Math.round((dist / 60) * 60); // assume 60km/h avg speed
    return { distance: dist, duration: estimatedMins };
  }

  return { distance: 0, duration: 0 };
}
