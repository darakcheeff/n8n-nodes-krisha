"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Krisha = void 0;
const KrishaApi_1 = require("./KrishaApi");
function getWatchState(ctx) {
    const data = ctx.getWorkflowStaticData('global');
    if (!data.krishaWatch) {
        data.krishaWatch = { adverts: {}, searches: {} };
    }
    const state = data.krishaWatch;
    if (!state.adverts)
        state.adverts = {};
    if (!state.searches)
        state.searches = {};
    return state;
}
class Krisha {
    constructor() {
        this.description = {
            displayName: 'Krisha.kz',
            name: 'krisha',
            icon: 'file:krisha.svg',
            group: ['transform'],
            version: 1,
            subtitle: '={{$parameter["resource"] + ": " + $parameter["operation"]}}',
            description: 'Search Krisha.kz real estate, inspect adverts/maps, and monitor watchlist for new listings & price drops',
            defaults: {
                name: 'Krisha.kz',
            },
            inputs: ['main'],
            outputs: ['main'],
            properties: [
                {
                    displayName: 'Resource',
                    name: 'resource',
                    type: 'options',
                    noDataExpression: true,
                    options: [
                        { name: 'Advert', value: 'advert' },
                        { name: 'Map & Complexes', value: 'map' },
                        { name: 'Watchlist Monitor', value: 'watchlist' },
                    ],
                    default: 'advert',
                },
                // ---- ADVERT OPERATIONS ----
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['advert'] } },
                    options: [
                        { name: 'Search Adverts', value: 'search' },
                        { name: 'Get Advert Details', value: 'getDetail' },
                        { name: 'Get Advert Phones', value: 'getPhones' },
                        { name: 'Get Advert Params', value: 'getParams' },
                        { name: 'Get Related Adverts', value: 'getRelated' },
                    ],
                    default: 'search',
                },
                // ---- MAP OPERATIONS ----
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['map'] } },
                    options: [
                        { name: 'Search Map Clusters', value: 'clusters' },
                        { name: 'Get Complexes List', value: 'complexes' },
                    ],
                    default: 'clusters',
                },
                // ---- WATCHLIST OPERATIONS ----
                {
                    displayName: 'Operation',
                    name: 'operation',
                    type: 'options',
                    noDataExpression: true,
                    displayOptions: { show: { resource: ['watchlist'] } },
                    options: [
                        {
                            name: 'Prepare Watch Item (For DB Table)',
                            value: 'prepareWatchItem',
                            description: 'Normalizes Krisha Lite webhook payload (with channelId) and fetches initial price/baseline IDs for DB insert',
                        },
                        {
                            name: 'Check Watch Row (From DB Table)',
                            value: 'checkWatchRow',
                            description: 'Checks one DB row (advert or search) for price drop or new adverts and outputs Mattermost alerts + updated row',
                        },
                        {
                            name: 'Add / Update From Krisha Lite Webhook (Static)',
                            value: 'addFromWebhook',
                            description: 'Accepts shared advert or saved search JSON from Krisha Lite app (stored in workflow static data)',
                        },
                        {
                            name: 'Check Updates (Static)',
                            value: 'checkUpdates',
                            description: 'Checks all watched searches and adverts in static data and outputs Mattermost-ready alerts',
                        },
                        { name: 'List Watchlist', value: 'list' },
                        { name: 'Remove Watch Item', value: 'remove' },
                    ],
                    default: 'checkWatchRow',
                },
                // ---- COMMON PARAMETERS ----
                {
                    displayName: 'Advert ID',
                    name: 'advertId',
                    type: 'string',
                    default: '',
                    required: true,
                    displayOptions: {
                        show: {
                            resource: ['advert'],
                            operation: ['getDetail', 'getPhones', 'getParams', 'getRelated'],
                        },
                    },
                },
                {
                    displayName: 'Category ID',
                    name: 'catId',
                    type: 'options',
                    options: [
                        { name: 'Купить квартиру (1)', value: '1' },
                        { name: 'Снять квартиру (2)', value: '2' },
                        { name: 'Купить дом (3)', value: '3' },
                        { name: 'Снять дом (4)', value: '4' },
                        { name: 'Участки (10)', value: '10' },
                    ],
                    default: '1',
                    displayOptions: {
                        show: {
                            resource: ['advert', 'map'],
                            operation: ['search', 'clusters'],
                        },
                    },
                },
                {
                    displayName: 'City / Region ID',
                    name: 'cityId',
                    type: 'options',
                    options: [
                        { name: 'Астана (105)', value: '105' },
                        { name: 'Алматы (2)', value: '2' },
                        { name: 'Шымкент (232)', value: '232' },
                        { name: 'Караганда (119)', value: '119' },
                        { name: 'Весь Казахстан (0)', value: '0' },
                    ],
                    default: '105',
                    displayOptions: {
                        show: {
                            resource: ['advert', 'map'],
                            operation: ['search', 'clusters', 'complexes'],
                        },
                    },
                },
                {
                    displayName: 'Rooms (comma-separated, e.g. 2,3)',
                    name: 'rooms',
                    type: 'string',
                    default: '',
                    displayOptions: {
                        show: {
                            resource: ['advert', 'map'],
                            operation: ['search', 'clusters'],
                        },
                    },
                },
                {
                    displayName: 'Price From (₸)',
                    name: 'priceFrom',
                    type: 'string',
                    default: '',
                    displayOptions: { show: { resource: ['advert', 'map'], operation: ['search', 'clusters'] } },
                },
                {
                    displayName: 'Price To (₸)',
                    name: 'priceTo',
                    type: 'string',
                    default: '',
                    displayOptions: { show: { resource: ['advert', 'map'], operation: ['search', 'clusters'] } },
                },
                {
                    displayName: 'Owner Only',
                    name: 'ownerOnly',
                    type: 'boolean',
                    default: false,
                    displayOptions: { show: { resource: ['advert', 'map'], operation: ['search', 'clusters'] } },
                },
                {
                    displayName: 'Map Area Polygon (p<lat1>,<lon1>,...)',
                    name: 'mapAreaPolygon',
                    type: 'string',
                    default: '',
                    displayOptions: { show: { resource: ['advert', 'map'], operation: ['search', 'clusters'] } },
                },
                {
                    displayName: 'Limit',
                    name: 'limit',
                    type: 'number',
                    default: 20,
                    displayOptions: { show: { resource: ['advert'], operation: ['search'] } },
                },
                // Map bounds
                {
                    displayName: 'Top-Left Lat',
                    name: 'topLat',
                    type: 'number',
                    default: 51.20,
                    displayOptions: { show: { resource: ['map'], operation: ['clusters'] } },
                },
                {
                    displayName: 'Top-Left Lon',
                    name: 'leftLon',
                    type: 'number',
                    default: 71.30,
                    displayOptions: { show: { resource: ['map'], operation: ['clusters'] } },
                },
                {
                    displayName: 'Bottom-Right Lat',
                    name: 'botLat',
                    type: 'number',
                    default: 51.05,
                    displayOptions: { show: { resource: ['map'], operation: ['clusters'] } },
                },
                {
                    displayName: 'Bottom-Right Lon',
                    name: 'rightLon',
                    type: 'number',
                    default: 71.55,
                    displayOptions: { show: { resource: ['map'], operation: ['clusters'] } },
                },
                {
                    displayName: 'Precision (4-8)',
                    name: 'precision',
                    type: 'number',
                    default: 6,
                    displayOptions: { show: { resource: ['map'], operation: ['clusters'] } },
                },
                // Watchlist remove key
                {
                    displayName: 'Item Key / Advert ID to Remove',
                    name: 'removeKey',
                    type: 'string',
                    default: '',
                    displayOptions: { show: { resource: ['watchlist'], operation: ['remove'] } },
                },
            ],
        };
    }
    async execute() {
        const items = this.getInputData();
        const out = [];
        for (let i = 0; i < Math.max(1, items.length); i++) {
            const resource = this.getNodeParameter('resource', i);
            const operation = this.getNodeParameter('operation', i);
            if (resource === 'advert') {
                if (operation === 'search') {
                    const roomsStr = this.getNodeParameter('rooms', i, '').trim();
                    const f = {
                        catId: this.getNodeParameter('catId', i, '1'),
                        cityId: this.getNodeParameter('cityId', i, '105'),
                        rooms: roomsStr ? roomsStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
                        priceFrom: this.getNodeParameter('priceFrom', i, ''),
                        priceTo: this.getNodeParameter('priceTo', i, ''),
                        ownerOnly: this.getNodeParameter('ownerOnly', i, false),
                        mapAreaPolygon: this.getNodeParameter('mapAreaPolygon', i, ''),
                        limit: this.getNodeParameter('limit', i, 20),
                    };
                    const res = await (0, KrishaApi_1.searchAdverts)(f);
                    out.push({ json: res });
                }
                else if (operation === 'getDetail') {
                    const id = this.getNodeParameter('advertId', i);
                    const res = await (0, KrishaApi_1.getAdvertDetail)(id);
                    out.push({ json: res });
                }
                else if (operation === 'getPhones') {
                    const id = this.getNodeParameter('advertId', i);
                    const phones = await (0, KrishaApi_1.getAdvertPhones)(id);
                    out.push({ json: { advertId: id, phones } });
                }
                else if (operation === 'getParams') {
                    const id = this.getNodeParameter('advertId', i);
                    const params = await (0, KrishaApi_1.getAdvertParams)(id);
                    out.push({ json: { advertId: id, params } });
                }
                else if (operation === 'getRelated') {
                    const id = this.getNodeParameter('advertId', i);
                    const related = await (0, KrishaApi_1.getRelatedAdverts)(id);
                    out.push({ json: { advertId: id, related } });
                }
            }
            else if (resource === 'map') {
                if (operation === 'clusters') {
                    const roomsStr = this.getNodeParameter('rooms', i, '').trim();
                    const f = {
                        catId: this.getNodeParameter('catId', i, '1'),
                        cityId: this.getNodeParameter('cityId', i, '105'),
                        rooms: roomsStr ? roomsStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
                        priceFrom: this.getNodeParameter('priceFrom', i, ''),
                        priceTo: this.getNodeParameter('priceTo', i, ''),
                        ownerOnly: this.getNodeParameter('ownerOnly', i, false),
                        mapAreaPolygon: this.getNodeParameter('mapAreaPolygon', i, ''),
                    };
                    const res = await (0, KrishaApi_1.searchMapClusters)(f, this.getNodeParameter('topLat', i), this.getNodeParameter('leftLon', i), this.getNodeParameter('botLat', i), this.getNodeParameter('rightLon', i), this.getNodeParameter('precision', i, 6));
                    out.push({ json: res });
                }
                else if (operation === 'complexes') {
                    const cityId = this.getNodeParameter('cityId', i, '105');
                    const complexes = await (0, KrishaApi_1.getMapComplexes)(cityId);
                    out.push({ json: { regionId: cityId, count: complexes.length, complexes } });
                }
            }
            else if (resource === 'watchlist') {
                const state = getWatchState(this);
                if (operation === 'prepareWatchItem') {
                    const body = (items[i]?.json?.body || items[i]?.json || {});
                    const itemType = String(body.type || 'advert');
                    const channelId = String(body.channelId || body.channel_id || '').trim();
                    if (itemType === 'advert') {
                        const id = String(body.id || '').trim();
                        if (!id)
                            throw new Error('Missing advert id in webhook payload');
                        let price = Number(body.price || 0);
                        let title = String(body.title || `Объявление #${id}`);
                        if (!price) {
                            const d = await (0, KrishaApi_1.getAdvertDetail)(id);
                            price = d.price;
                            title = d.title;
                        }
                        const watchKey = `advert:${id}:${channelId || 'default'}`;
                        out.push({
                            json: {
                                watch_key: watchKey,
                                item_type: 'advert',
                                channel_id: channelId,
                                label: title,
                                advert_id: id,
                                last_price: price,
                                filter_json: {},
                                seen_ids: [],
                                mattermostText: `🔔 **Отслеживание цены включено**\n[${title}](https://krisha.kz/a/show/${id})\nТекущая цена: **${(0, KrishaApi_1.formatPrice)(price)}**`,
                            },
                        });
                    }
                    else {
                        const label = String(body.label || 'Сохранённый поиск');
                        const filter = (body.filter || {});
                        const watchKey = `search:${String(body.key || label)}:${channelId || 'default'}`;
                        const initial = await (0, KrishaApi_1.searchAdverts)({ ...filter, sort: 'new', limit: 30 });
                        out.push({
                            json: {
                                watch_key: watchKey,
                                item_type: 'search',
                                channel_id: channelId,
                                label,
                                advert_id: '',
                                last_price: 0,
                                filter_json: filter,
                                seen_ids: initial.adverts.map((a) => a.id),
                                nbTotal: initial.nbTotal,
                                mattermostText: `🔔 **Отслеживание поиска включено**\n**${label}**\nСейчас найдено: **${initial.nbTotal}** объявлений. Уведомлю о новых!`,
                            },
                        });
                    }
                }
                else if (operation === 'checkWatchRow') {
                    const row = (items[i]?.json || {});
                    const watchKey = String(row.watch_key || '');
                    const itemType = String(row.item_type || 'advert');
                    const channelId = String(row.channel_id || '');
                    const label = String(row.label || '');
                    if (itemType === 'advert') {
                        const advId = String(row.advert_id || '');
                        const oldPrice = Number(row.last_price || 0);
                        if (!advId)
                            continue;
                        try {
                            const live = await (0, KrishaApi_1.getAdvertDetail)(advId);
                            if (live.price > 0 && oldPrice > 0 && live.price < oldPrice) {
                                const diff = oldPrice - live.price;
                                const pct = ((diff / oldPrice) * 100).toFixed(1);
                                out.push({
                                    json: {
                                        hasUpdate: true,
                                        eventType: 'price_drop',
                                        watch_key: watchKey,
                                        channel_id: channelId,
                                        advert_id: advId,
                                        oldPrice,
                                        new_last_price: live.price,
                                        new_seen_ids: [],
                                        mattermostText: `📉 **Цена снизилась на ${(0, KrishaApi_1.formatPrice)(diff)} (-${pct}%)!**\n` +
                                            `**[${live.title}](${live.url})**\n` +
                                            `Было: ~~${(0, KrishaApi_1.formatPrice)(oldPrice)}~~ → Стало: **${live.priceDisplay}**\n` +
                                            `📍 ${live.address}`,
                                    },
                                });
                            }
                        }
                        catch {
                            // Ignore archived/unavailable advert
                        }
                    }
                    else if (itemType === 'search') {
                        const rawFilter = typeof row.filter_json === 'string'
                            ? JSON.parse(row.filter_json)
                            : (row.filter_json || {});
                        const rawSeen = typeof row.seen_ids === 'string'
                            ? JSON.parse(row.seen_ids)
                            : (Array.isArray(row.seen_ids) ? row.seen_ids : []);
                        const seen = new Set(rawSeen.map(String));
                        try {
                            const res = await (0, KrishaApi_1.searchAdverts)({ ...rawFilter, sort: 'new', limit: 25 });
                            const fresh = res.adverts.filter((a) => !seen.has(a.id));
                            if (fresh.length > 0) {
                                for (const a of fresh)
                                    seen.add(a.id);
                                const updatedSeen = Array.from(seen).slice(-200);
                                for (const a of fresh) {
                                    out.push({
                                        json: {
                                            hasUpdate: true,
                                            eventType: 'new_advert',
                                            watch_key: watchKey,
                                            channel_id: channelId,
                                            advert_id: a.id,
                                            new_last_price: 0,
                                            new_seen_ids: updatedSeen,
                                            mattermostText: `🏠 **Новое объявление по поиску «${label}»**\n` +
                                                `**[${a.title}](${a.url})** — **${a.priceDisplay}**\n` +
                                                `📍 ${a.address}` +
                                                (a.complexName ? `\n🏢 ЖК ${a.complexName}` : '') +
                                                (a.isOwner ? `\n✅ От хозяина` : ''),
                                        },
                                    });
                                }
                            }
                        }
                        catch {
                            // Ignore transient search error
                        }
                    }
                }
                else if (operation === 'addFromWebhook') {
                    const body = (items[i]?.json?.body || items[i]?.json || {});
                    const type = String(body.type || 'advert');
                    if (type === 'advert') {
                        const id = String(body.id || '');
                        if (!id)
                            throw new Error('Missing advert id in webhook payload');
                        let price = Number(body.price || 0);
                        let title = String(body.title || `Объявление #${id}`);
                        if (!price) {
                            const d = await (0, KrishaApi_1.getAdvertDetail)(id);
                            price = d.price;
                            title = d.title;
                        }
                        state.adverts[id] = {
                            id,
                            title,
                            lastPrice: price,
                            url: `https://krisha.kz/a/show/${id}`,
                            addedAt: new Date().toISOString(),
                        };
                        out.push({
                            json: {
                                ok: true,
                                action: 'watched_advert',
                                advert: state.adverts[id],
                                mattermostText: `🔔 **Отслеживание цены включено**\n[${title}](https://krisha.kz/a/show/${id})\nТекущая цена: **${(0, KrishaApi_1.formatPrice)(price)}**`,
                            },
                        });
                    }
                    else if (type === 'search') {
                        const label = String(body.label || 'Сохранённый поиск');
                        const filter = (body.filter || {});
                        const key = String(body.key || JSON.stringify(filter));
                        const initial = await (0, KrishaApi_1.searchAdverts)({ ...filter, sort: 'new', limit: 30 });
                        state.searches[key] = {
                            key,
                            label,
                            filter,
                            seenIds: initial.adverts.map((a) => a.id),
                            addedAt: new Date().toISOString(),
                        };
                        out.push({
                            json: {
                                ok: true,
                                action: 'watched_search',
                                label,
                                nbTotal: initial.nbTotal,
                                baselineCount: initial.adverts.length,
                                mattermostText: `🔔 **Отслеживание поиска включено**\n**${label}**\nСейчас найдено: **${initial.nbTotal}** объявлений. Уведомлю о новых!`,
                            },
                        });
                    }
                }
                else if (operation === 'list') {
                    out.push({
                        json: {
                            advertsCount: Object.keys(state.adverts).length,
                            searchesCount: Object.keys(state.searches).length,
                            adverts: Object.values(state.adverts),
                            searches: Object.values(state.searches),
                        },
                    });
                }
                else if (operation === 'remove') {
                    const k = this.getNodeParameter('removeKey', i, '');
                    const removedAdvert = Boolean(state.adverts[k]);
                    const removedSearch = Boolean(state.searches[k]);
                    delete state.adverts[k];
                    delete state.searches[k];
                    out.push({ json: { removedKey: k, removedAdvert, removedSearch } });
                }
                else if (operation === 'checkUpdates') {
                    // 1. Check watched adverts for price drops
                    for (const adv of Object.values(state.adverts)) {
                        try {
                            const live = await (0, KrishaApi_1.getAdvertDetail)(adv.id);
                            if (live.price > 0 && adv.lastPrice > 0 && live.price < adv.lastPrice) {
                                const diff = adv.lastPrice - live.price;
                                const pct = ((diff / adv.lastPrice) * 100).toFixed(1);
                                const oldP = adv.lastPrice;
                                adv.lastPrice = live.price;
                                out.push({
                                    json: {
                                        eventType: 'price_drop',
                                        advertId: adv.id,
                                        oldPrice: oldP,
                                        newPrice: live.price,
                                        priceDiff: diff,
                                        advert: live,
                                        mattermostText: `📉 **Цена снизилась на ${(0, KrishaApi_1.formatPrice)(diff)} (-${pct}%)!**\n` +
                                            `**[${live.title}](${live.url})**\n` +
                                            `Было: ~~${(0, KrishaApi_1.formatPrice)(oldP)}~~ → Стало: **${live.priceDisplay}**\n` +
                                            `📍 ${live.address}`,
                                    },
                                });
                            }
                            else if (live.price > 0 && adv.lastPrice === 0) {
                                adv.lastPrice = live.price;
                            }
                        }
                        catch {
                            // Advert might be archived/removed; ignore transient errors
                        }
                    }
                    // 2. Check watched searches for newly posted adverts
                    for (const s of Object.values(state.searches)) {
                        try {
                            const res = await (0, KrishaApi_1.searchAdverts)({ ...s.filter, sort: 'new', limit: 25 });
                            const seen = new Set(s.seenIds || []);
                            const fresh = res.adverts.filter((a) => !seen.has(a.id));
                            for (const a of fresh) {
                                seen.add(a.id);
                                out.push({
                                    json: {
                                        eventType: 'new_advert',
                                        searchLabel: s.label,
                                        advertId: a.id,
                                        advert: a,
                                        mattermostText: `🏠 **Новое объявление по поиску «${s.label}»**\n` +
                                            `**[${a.title}](${a.url})** — **${a.priceDisplay}**\n` +
                                            `📍 ${a.address}` +
                                            (a.complexName ? `\n🏢 ЖК ${a.complexName}` : '') +
                                            (a.isOwner ? `\n✅ От хозяина` : ''),
                                    },
                                });
                            }
                            // Keep last 200 seen IDs
                            s.seenIds = Array.from(seen).slice(-200);
                        }
                        catch {
                            // Ignore transient search error
                        }
                    }
                }
            }
        }
        return [out];
    }
}
exports.Krisha = Krisha;
//# sourceMappingURL=Krisha.node.js.map