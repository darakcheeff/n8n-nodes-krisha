import crypto from 'crypto';

export const KRISHA_APP_BASE = 'https://app.krisha.kz/';
export const KRISHA_API_BASE = 'https://api.krisha.kz/';
const APP_ID = '692883556464';
const APP_KEY = '52df8c7e62b109b773431c16310f38f2';
const PHONE_ID = crypto.randomUUID();

export interface KrishaSearchParams {
	catId?: string;
	cityId?: string;
	rooms?: string[];
	priceFrom?: string;
	priceTo?: string;
	squareFrom?: string;
	squareTo?: string;
	yearFrom?: string;
	yearTo?: string;
	floorFrom?: string;
	floorTo?: string;
	hasPhotoOnly?: boolean;
	ownerOnly?: boolean;
	notFirstFloor?: boolean;
	notLastFloor?: boolean;
	complexId?: string;
	mapAreaPolygon?: string;
	textQuery?: string;
	sort?: string;
	limit?: number;
	offset?: number;
}

export interface KrishaAdvertSummary {
	id: string;
	title: string;
	price: number;
	priceDisplay: string;
	address: string;
	city: string;
	complexName: string;
	rooms: number;
	square: number;
	lat: number;
	lon: number;
	isOwner: boolean;
	photo: string;
	url: string;
	updatedAt: string;
}

function commonHeaders(): Record<string, string> {
	return {
		'User-Agent': 'Krisha/23.6.16 (Android 9; n8n-nodes-krisha)',
		Accept: 'application/json',
		'Accept-Language': 'ru',
		'app-platform': 'android',
		'app-version': '23.6.16',
		'APP-PHOTO-FORMAT': 'webp',
		'x-app-platform': 'android',
		'x-app-version': '23.6.16',
		'x-app-platform-version': '28',
		'app-language': 'ru',
		'x-app-lang': 'ru',
		'app-build-name': 'huawei',
		'X-PHONE-ID': PHONE_ID,
	};
}

export async function krishaGet(
	baseUrl: string,
	path: string,
	params: Record<string, string | string[] | undefined> = {},
): Promise<any> {
	const sp = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) {
		if (v === undefined || v === '') continue;
		if (Array.isArray(v)) {
			for (const item of v) {
				if (item !== undefined && item !== '') sp.append(k, item);
			}
		} else {
			sp.append(k, v);
		}
	}
	sp.append('appKey', APP_KEY);
	sp.append('appId', APP_ID);

	const url = `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}?${sp.toString()}`;
	const resp = await fetch(url, { headers: commonHeaders() });
	const text = await resp.text();
	if (!resp.ok) {
		throw new Error(`Krisha API HTTP ${resp.status}: ${text.slice(0, 250)}`);
	}
	return JSON.parse(text);
}

export function buildFilterQuery(f: KrishaSearchParams): Record<string, string | string[] | undefined> {
	const q: Record<string, string | string[] | undefined> = {
		catId: f.catId || '1',
	};
	if (f.cityId && f.cityId !== '0') {
		q['query[data][map.geo_id][]'] = [f.cityId];
	}
	if (f.rooms && f.rooms.length > 0) {
		if (f.rooms.length === 1 && f.rooms[0] !== '5') {
			q['query[data][live.rooms]'] = f.rooms[0];
		} else {
			const expanded: string[] = [];
			for (const r of f.rooms) {
				if (r === '5') expanded.push('5', '6', '7');
				else expanded.push(r);
			}
			q['query[data][live.rooms][]'] = expanded;
		}
	}
	if (f.priceFrom) q['query[data][_price.srch][from]'] = f.priceFrom;
	if (f.priceTo) q['query[data][_price.srch][to]'] = f.priceTo;
	if (f.squareFrom) q['query[data][live.square][from]'] = f.squareFrom;
	if (f.squareTo) q['query[data][live.square][to]'] = f.squareTo;
	if (f.yearFrom) q['query[data][house.year][from]'] = f.yearFrom;
	if (f.yearTo) q['query[data][house.year][to]'] = f.yearTo;
	if (f.floorFrom) q['query[data][flat.floor][from]'] = f.floorFrom;
	if (f.floorTo) q['query[data][flat.floor][to]'] = f.floorTo;
	if (f.hasPhotoOnly) q['query[data][_sys.hasphoto]'] = '1';
	if (f.ownerOnly) q['query[data][who]'] = '1';
	if (f.notFirstFloor) q['query[data][flat.floor_not_first]'] = '1';
	if (f.notLastFloor) q['query[data][flat.floor_not_last]'] = '1';
	if (f.complexId) q['query[data][map.complex]'] = f.complexId;
	if (f.mapAreaPolygon) q['query[data][map.location][areas]'] = f.mapAreaPolygon;
	if (f.textQuery) q['query[data][text]'] = f.textQuery;
	if (f.sort) q['query[data][sort]'] = f.sort;
	return q;
}

export function formatPrice(price: number): string {
	if (!price || price <= 0) return 'Цена не указана';
	return `${Math.round(price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

export function normalizeAdvert(raw: any): KrishaAdvertSummary {
	const d = raw?.data || raw || {};
	const id = String(raw?.id || d?.id || '');
	const price = Number(d.price || 0);
	const priceTitle = typeof d.priceTitle === 'string' && d.priceTitle
		? d.priceTitle.replace(/\u00A0/g, ' ')
		: formatPrice(price);

	let photo = '';
	if (raw?.Files && typeof raw.Files === 'object') {
		const firstKey = Object.keys(raw.Files)[0];
		if (firstKey && raw.Files[firstKey]?.path) photo = String(raw.Files[firstKey].path);
	}
	const addrParts = [d['map.city'], d['map.district'], [d['map.street'], d['map.house_num']].filter(Boolean).join(' ')].filter(Boolean);
	return {
		id,
		title: String(d.title || `Объявление #${id}`),
		price,
		priceDisplay: priceTitle,
		address: addrParts.join(', ') || String(d['map.geo_text'] || ''),
		city: String(d['map.city'] || ''),
		complexName: String(d['house.complex_name'] || ''),
		rooms: Number(d['live.rooms'] || 0),
		square: Number(d['live.square'] || 0),
		lat: Number(d['map.lat'] || 0),
		lon: Number(d['map.lon'] || 0),
		isOwner: String(d.who || '') === '1',
		photo,
		url: `https://krisha.kz/a/show/${id}`,
		updatedAt: String(raw?.updated_at || raw?.created_at || ''),
	};
}

export async function searchAdverts(f: KrishaSearchParams): Promise<{ nbTotal: number; adverts: KrishaAdvertSummary[] }> {
	const q = buildFilterQuery(f);
	q.withAdverts = '1';
	q.limit = String(f.limit || 20);
	q.offset = String(f.offset || 0);
	const res = await krishaGet(KRISHA_APP_BASE, 'a/search', q);
	const list = Array.isArray(res?.adverts) ? res.adverts.map(normalizeAdvert) : [];
	return { nbTotal: Number(res?.nbTotal || 0), adverts: list };
}

export async function getAdvertDetail(advertId: string): Promise<KrishaAdvertSummary & { raw: any }> {
	const raw = await krishaGet(KRISHA_API_BASE, 'v1/adverts/getOne.json', { id: advertId });
	return { ...normalizeAdvert(raw), raw };
}

export async function getAdvertPhones(advertId: string): Promise<string[]> {
	const res = await krishaGet(KRISHA_APP_BASE, 'a/getPhones', { id: advertId });
	const arr = res?.data?.phones || res?.phones || [];
	return Array.isArray(arr) ? arr.map(String) : [];
}

export async function getAdvertParams(advertId: string): Promise<any[]> {
	const res = await krishaGet(KRISHA_APP_BASE, 'a/getShowParams', { id: advertId });
	return Array.isArray(res?.params?.all) ? res.params.all : [];
}

export async function getRelatedAdverts(advertId: string): Promise<any[]> {
	const res = await krishaGet(KRISHA_APP_BASE, 'a/getRelatedAdverts', { id: advertId });
	return Array.isArray(res) ? res : [];
}

export async function getMapComplexes(regionId: string): Promise<any[]> {
	const res = await krishaGet(KRISHA_APP_BASE, 'complex/getMapComplexes', { regionId });
	return Array.isArray(res) ? res : [];
}

export function encodeGeohash(lat: number, lon: number, precision = 12): string {
	const base32 = '0123456789bcdefghjkmnpqrstuvwxyz';
	const bits = [16, 8, 4, 2, 1];
	let latRange = [-90.0, 90.0];
	let lonRange = [-180.0, 180.0];
	let bit = 0;
	let ch = 0;
	let even = true;
	let out = '';
	while (out.length < precision) {
		if (even) {
			const mid = (lonRange[0] + lonRange[1]) / 2;
			if (lon > mid) { ch |= bits[bit]; lonRange[0] = mid; }
			else lonRange[1] = mid;
		} else {
			const mid = (latRange[0] + latRange[1]) / 2;
			if (lat > mid) { ch |= bits[bit]; latRange[0] = mid; }
			else latRange[1] = mid;
		}
		even = !even;
		if (bit < 4) bit++;
		else { out += base32[ch]; bit = 0; ch = 0; }
	}
	return out;
}

export async function searchMapClusters(
	f: KrishaSearchParams,
	topLat: number,
	leftLon: number,
	botLat: number,
	rightLon: number,
	precision = 6,
): Promise<{ nbTotal: number; groups: any[] }> {
	const q = buildFilterQuery(f);
	q.storageId = 'live';
	q.limit = '256';
	q['query[data][map.location][geo_bounding_box][top_left]'] = encodeGeohash(topLat, leftLon, 12);
	q['query[data][map.location][geo_bounding_box][bottom_right]'] = encodeGeohash(botLat, rightLon, 12);
	q['groupBy[geoHashGrid]'] = '1';
	q['groupBy[field]'] = 'map.location';
	q['groupBy[size]'] = '256';
	q['groupBy[precision]'] = String(precision);
	const res = await krishaGet(KRISHA_APP_BASE, 'a/searchAndGroupBy', q);
	return { nbTotal: Number(res?.nbTotal || 0), groups: Array.isArray(res?.groups) ? res.groups : [] };
}
