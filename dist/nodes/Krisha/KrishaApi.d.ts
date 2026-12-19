export declare const KRISHA_APP_BASE = "https://app.krisha.kz/";
export declare const KRISHA_API_BASE = "https://api.krisha.kz/";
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
export declare function krishaGet(baseUrl: string, path: string, params?: Record<string, string | string[] | undefined>): Promise<any>;
export declare function buildFilterQuery(f: KrishaSearchParams): Record<string, string | string[] | undefined>;
export declare function formatPrice(price: number): string;
export declare function normalizeAdvert(raw: any): KrishaAdvertSummary;
export declare function searchAdverts(f: KrishaSearchParams): Promise<{
    nbTotal: number;
    adverts: KrishaAdvertSummary[];
}>;
export declare function getAdvertDetail(advertId: string): Promise<KrishaAdvertSummary & {
    raw: any;
}>;
export declare function getAdvertPhones(advertId: string): Promise<string[]>;
export declare function getAdvertParams(advertId: string): Promise<any[]>;
export declare function getRelatedAdverts(advertId: string): Promise<any[]>;
export declare function getMapComplexes(regionId: string): Promise<any[]>;
export declare function encodeGeohash(lat: number, lon: number, precision?: number): string;
export declare function searchMapClusters(f: KrishaSearchParams, topLat: number, leftLon: number, botLat: number, rightLon: number, precision?: number): Promise<{
    nbTotal: number;
    groups: any[];
}>;
