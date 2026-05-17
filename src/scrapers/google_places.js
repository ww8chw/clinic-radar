export function parseGooglePlaces(jsonText) {
  const data = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  const places = data.places ?? data.results ?? [];
  return places.map(p => ({
    placeId: p.id ?? p.place_id,
    name: p.displayName?.text ?? p.name,
    address: p.formattedAddress ?? p.vicinity,
    lat: p.location?.latitude ?? p.geometry?.location?.lat,
    lng: p.location?.longitude ?? p.geometry?.location?.lng,
    rating: p.rating ?? null,
    reviewCount: p.userRatingCount ?? p.user_ratings_total ?? 0,
    types: p.types ?? [],
    primaryType: p.primaryType ?? null,
    businessStatus: p.businessStatus ?? 'OPERATIONAL',
  }));
}

function nameKey(s) {
  return (s || '').replace(/\s+/g,'').replace(/(診所|醫院|院區|院|診療所)$/,'');
}

export function mergeWithNhi(places, nhiRows) {
  const nhiByName = {};
  for (const n of nhiRows) nhiByName[nameKey(n.name)] = n;
  return places.map(p => {
    const match = nhiByName[nameKey(p.name)];
    return {
      ...p,
      quarterlyNhiClaim: match?.quarterlyNhiClaim ?? 0,
      googleRating: p.rating,
      googleReviewCount: p.reviewCount,
    };
  });
}
