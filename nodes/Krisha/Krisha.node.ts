import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

import {
	formatPrice,
	getAdvertDetail,
	getAdvertParams,
	getAdvertPhones,
	getMapComplexes,
	getRelatedAdverts,
	KrishaSearchParams,
	searchAdverts,
	searchMapClusters,
} from './KrishaApi';

interface WatchedAdvert {
	id: string;
	title: string;
	lastPrice: number;
	url: string;
	addedAt: string;
}

interface WatchedSearch {
	key: string;
	label: string;
	filter: KrishaSearchParams;
	seenIds: string[];
	addedAt: string;
}

interface KrishaWatchState {
	adverts: Record<string, WatchedAdvert>;
	searches: Record<string, WatchedSearch>;
}

function getWatchState(ctx: IExecuteFunctions): KrishaWatchState {
	const data = ctx.getWorkflowStaticData('global') as IDataObject;
	if (!data.krishaWatch) {
		data.krishaWatch = { adverts: {}, searches: {} };
	}
	const state = data.krishaWatch as unknown as KrishaWatchState;
	if (!state.adverts) state.adverts = {};
	if (!state.searches) state.searches = {};
	return state;
}

export class Krisha implements INodeType {
	description: INodeTypeDescription = {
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
						name: 'Add / Update From Krisha Lite Webhook',
						value: 'addFromWebhook',
						description: 'Accepts shared advert or saved search JSON from Krisha Lite app',
					},
					{
						name: 'Check Updates (New Adverts & Price Drops)',
						value: 'checkUpdates',
						description: 'Checks all watched searches and adverts and outputs Mattermost-ready alerts',
					},
					{ name: 'List Watchlist', value: 'list' },
					{ name: 'Remove Watch Item', value: 'remove' },
				],
				default: 'checkUpdates',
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

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < Math.max(1, items.length); i++) {
			const resource = this.getNodeParameter('resource', i) as string;
			const operation = this.getNodeParameter('operation', i) as string;

			if (resource === 'advert') {
				if (operation === 'search') {
					const roomsStr = (this.getNodeParameter('rooms', i, '') as string).trim();
					const f: KrishaSearchParams = {
						catId: this.getNodeParameter('catId', i, '1') as string,
						cityId: this.getNodeParameter('cityId', i, '105') as string,
						rooms: roomsStr ? roomsStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
						priceFrom: this.getNodeParameter('priceFrom', i, '') as string,
						priceTo: this.getNodeParameter('priceTo', i, '') as string,
						ownerOnly: this.getNodeParameter('ownerOnly', i, false) as boolean,
						mapAreaPolygon: this.getNodeParameter('mapAreaPolygon', i, '') as string,
						limit: this.getNodeParameter('limit', i, 20) as number,
					};
					const res = await searchAdverts(f);
					out.push({ json: res as unknown as IDataObject });
				} else if (operation === 'getDetail') {
					const id = this.getNodeParameter('advertId', i) as string;
					const res = await getAdvertDetail(id);
					out.push({ json: res as unknown as IDataObject });
				} else if (operation === 'getPhones') {
					const id = this.getNodeParameter('advertId', i) as string;
					const phones = await getAdvertPhones(id);
					out.push({ json: { advertId: id, phones } });
				} else if (operation === 'getParams') {
					const id = this.getNodeParameter('advertId', i) as string;
					const params = await getAdvertParams(id);
					out.push({ json: { advertId: id, params } });
				} else if (operation === 'getRelated') {
					const id = this.getNodeParameter('advertId', i) as string;
					const related = await getRelatedAdverts(id);
					out.push({ json: { advertId: id, related } });
				}
			} else if (resource === 'map') {
				if (operation === 'clusters') {
					const roomsStr = (this.getNodeParameter('rooms', i, '') as string).trim();
					const f: KrishaSearchParams = {
						catId: this.getNodeParameter('catId', i, '1') as string,
						cityId: this.getNodeParameter('cityId', i, '105') as string,
						rooms: roomsStr ? roomsStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
						priceFrom: this.getNodeParameter('priceFrom', i, '') as string,
						priceTo: this.getNodeParameter('priceTo', i, '') as string,
						ownerOnly: this.getNodeParameter('ownerOnly', i, false) as boolean,
						mapAreaPolygon: this.getNodeParameter('mapAreaPolygon', i, '') as string,
					};
					const res = await searchMapClusters(
						f,
						this.getNodeParameter('topLat', i) as number,
						this.getNodeParameter('leftLon', i) as number,
						this.getNodeParameter('botLat', i) as number,
						this.getNodeParameter('rightLon', i) as number,
						this.getNodeParameter('precision', i, 6) as number,
					);
					out.push({ json: res as unknown as IDataObject });
				} else if (operation === 'complexes') {
					const cityId = this.getNodeParameter('cityId', i, '105') as string;
					const complexes = await getMapComplexes(cityId);
					out.push({ json: { regionId: cityId, count: complexes.length, complexes } });
				}
			} else if (resource === 'watchlist') {
				const state = getWatchState(this);

				if (operation === 'addFromWebhook') {
					const body = (items[i]?.json?.body || items[i]?.json || {}) as IDataObject;
					const type = String(body.type || 'advert');
					if (type === 'advert') {
						const id = String(body.id || '');
						if (!id) throw new Error('Missing advert id in webhook payload');
						let price = Number(body.price || 0);
						let title = String(body.title || `Объявление #${id}`);
						if (!price) {
							const d = await getAdvertDetail(id);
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
								advert: state.adverts[id] as unknown as IDataObject,
								mattermostText: `🔔 **Отслеживание цены включено**\n[${title}](https://krisha.kz/a/show/${id})\nТекущая цена: **${formatPrice(price)}**`,
							},
						});
					} else if (type === 'search') {
						const label = String(body.label || 'Сохранённый поиск');
						const filter = (body.filter || {}) as KrishaSearchParams;
						const key = String(body.key || JSON.stringify(filter));
						const initial = await searchAdverts({ ...filter, sort: 'new', limit: 30 });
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
				} else if (operation === 'list') {
					out.push({
						json: {
							advertsCount: Object.keys(state.adverts).length,
							searchesCount: Object.keys(state.searches).length,
							adverts: Object.values(state.adverts) as unknown as IDataObject[],
							searches: Object.values(state.searches) as unknown as IDataObject[],
						},
					});
				} else if (operation === 'remove') {
					const k = this.getNodeParameter('removeKey', i, '') as string;
					const removedAdvert = Boolean(state.adverts[k]);
					const removedSearch = Boolean(state.searches[k]);
					delete state.adverts[k];
					delete state.searches[k];
					out.push({ json: { removedKey: k, removedAdvert, removedSearch } });
				} else if (operation === 'checkUpdates') {
					// 1. Check watched adverts for price drops
					for (const adv of Object.values(state.adverts)) {
						try {
							const live = await getAdvertDetail(adv.id);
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
										advert: live as unknown as IDataObject,
										mattermostText:
											`📉 **Цена снизилась на ${formatPrice(diff)} (-${pct}%)!**\n` +
											`**[${live.title}](${live.url})**\n` +
											`Было: ~~${formatPrice(oldP)}~~ → Стало: **${live.priceDisplay}**\n` +
											`📍 ${live.address}`,
									},
								});
							} else if (live.price > 0 && adv.lastPrice === 0) {
								adv.lastPrice = live.price;
							}
						} catch {
							// Advert might be archived/removed; ignore transient errors
						}
					}

					// 2. Check watched searches for newly posted adverts
					for (const s of Object.values(state.searches)) {
						try {
							const res = await searchAdverts({ ...s.filter, sort: 'new', limit: 25 });
							const seen = new Set(s.seenIds || []);
							const fresh = res.adverts.filter((a) => !seen.has(a.id));
							for (const a of fresh) {
								seen.add(a.id);
								out.push({
									json: {
										eventType: 'new_advert',
										searchLabel: s.label,
										advertId: a.id,
										advert: a as unknown as IDataObject,
										mattermostText:
											`🏠 **Новое объявление по поиску «${s.label}»**\n` +
											`**[${a.title}](${a.url})** — **${a.priceDisplay}**\n` +
											`📍 ${a.address}` +
											(a.complexName ? `\n🏢 ЖК ${a.complexName}` : '') +
											(a.isOwner ? `\n✅ От хозяина` : ''),
									},
								});
							}
							// Keep last 200 seen IDs
							s.seenIds = Array.from(seen).slice(-200);
						} catch {
							// Ignore transient search error
						}
					}
				}
			}
		}

		return [out];
	}
}
