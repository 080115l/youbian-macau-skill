/**
 * 游遍中国·澳门篇 地图导航链接生成与坐标校验
 * 坐标系：高德/腾讯 GCJ-02；百度 BD-09（coord_type=bd09ll）。
 * 导出：MacauMapLinks（UMD：浏览器全局 + module.exports）。
 */

(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MacauMapLinks = api;
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 省界多边形数据源：阿里云 DataV 公开行政区划 GeoJSON（820000 澳门特别行政区），公开下载后按经度均匀抽稀。
  // 共 74 点，坐标系 GCJ-02 近似；仅用于境内外粗复核，非测绘精确边界。
  // 矩形外接框（PROV_BBOX）仅作粗筛；最终是否在澳门境内由下方省界多边形逐环复核。
  const PROV_BBOX = {"minLng":113.533314,"maxLng":113.603873,"minLat":22.106214,"maxLat":22.214074};

  function inBBox(lng, lat) {
    return (
      lng >= PROV_BBOX.minLng && lng <= PROV_BBOX.maxLng &&
      lat >= PROV_BBOX.minLat && lat <= PROV_BBOX.maxLat
    );
  }

  // 澳门省界多边形（GCJ-02 近似，抽稀自公开 GeoJSON；顺时针外环，点在多边形内复核，非测绘精确边界）。
  const PROV_POLY = [[113.553916,22.125215],[113.553389,22.112664],[113.554447,22.107312],[113.559643,22.106216],[113.561045,22.106214],[113.576328,22.108147],[113.578953,22.108929],[113.580194,22.109694],[113.597564,22.125115],[113.603681,22.132371],[113.603873,22.132864],[113.601946,22.138113],[113.593091,22.162285],[113.586631,22.174165],[113.582019,22.182646],[113.575698,22.194265],[113.575472,22.199781],[113.573697,22.205587],[113.567629,22.209102],[113.567336,22.209241],[113.55711,22.213036],[113.556008,22.212463],[113.555864,22.212561],[113.555807,22.212703],[113.555932,22.214074],[113.555089,22.213974],[113.55474,22.213773],[113.554289,22.213656],[113.553843,22.213659],[113.553427,22.213776],[113.552808,22.213703],[113.552722,22.213604],[113.552132,22.213827],[113.550576,22.213861],[113.550287,22.213973],[113.549457,22.214005],[113.548496,22.213368],[113.54757,22.211492],[113.547515,22.211343],[113.547122,22.210753],[113.547063,22.210731],[113.546825,22.210294],[113.546644,22.210384],[113.54644,22.210146],[113.546291,22.210083],[113.546011,22.210094],[113.543261,22.210709],[113.541458,22.210708],[113.540832,22.210632],[113.540566,22.210549],[113.540073,22.210601],[113.538217,22.209386],[113.5391,22.206724],[113.539782,22.204445],[113.540515,22.203771],[113.540624,22.201871],[113.540764,22.199383],[113.53954,22.194664],[113.538742,22.191586],[113.534366,22.185627],[113.535335,22.185013],[113.534311,22.183656],[113.533508,22.181603],[113.533314,22.179271],[113.53456,22.174104],[113.535723,22.172545],[113.537107,22.170402],[113.537273,22.16918],[113.540985,22.161571],[113.544638,22.154083],[113.549079,22.149234],[113.550344,22.14785],[113.554638,22.142429],[113.553916,22.125215]];

  function pointInPolygon(lng, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      const onEdge = (lng === xi && lat === yi) || (lng === xj && lat === yj);
      if (onEdge) return true;
      const intersect = ((yi > lat) !== (yj > lat)) &&
        (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /** 校验坐标是否为有效数字、非 0,0 且落在澳门范围（bbox 粗筛 + 多边形复核）；点位名称必须非空 */
  function validatePoint(p) {
    if (!p || typeof p !== 'object') return false;
    const lng = Number(p.lng);
    const lat = Number(p.lat);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return false;
    if (lng === 0 || lat === 0) return false;
    if (typeof p.name !== 'string' || !p.name.trim()) return false;
    if (!inBBox(lng, lat)) return false;
    return pointInPolygon(lng, lat, PROV_POLY);
  }

  function checkPoint(p) {
    if (!validatePoint(p)) {
      throw new Error('点位名称缺失，或坐标缺失、非数字、为 0,0 或超出澳门范围，请核对点位');
    }
    return true;
  }

  /** GCJ-02 转 BD-09 */
  function gcj02ToBd09(lng, lat) {
    const x = lng;
    const y = lat;
    const z = Math.sqrt(x * x + y * y) + 0.00002 * Math.sin(y * Math.PI * 3000 / 180);
    const theta = Math.atan2(y, x) + 0.000003 * Math.cos(x * Math.PI * 3000 / 180);
    const bdLng = z * Math.cos(theta) + 0.0065;
    const bdLat = z * Math.sin(theta) + 0.006;
    return { lng: bdLng, lat: bdLat };
  }

  /** BD-09 转 GCJ-02 */
  function bd09ToGcj02(bdLng, bdLat) {
    const x = bdLng - 0.0065;
    const y = bdLat - 0.006;
    const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * Math.PI * 3000 / 180);
    const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * Math.PI * 3000 / 180);
    const gcjLng = z * Math.cos(theta);
    const gcjLat = z * Math.sin(theta);
    return { lng: gcjLng, lat: gcjLat };
  }

  const enc = encodeURIComponent;

  /** 单点定位链接（高德/百度/腾讯） */
  function pointLink(point, platform) {
    checkPoint(point);
    const name = enc(point.name);
    const city = enc(point.city || '澳门');
    if (platform === 'amap') {
      return `https://uri.amap.com/marker?position=${point.lng},${point.lat}&name=${name}&city=${city}&src=youbian-macau&callnative=1`;
    }
    if (platform === 'baidu') {
      const bd = gcj02ToBd09(point.lng, point.lat);
      return `https://api.map.baidu.com/marker?location=${bd.lat},${bd.lng}&title=${name}&content=${name}&output=html&coord_type=bd09ll&region=${city}`;
    }
    if (platform === 'qq') {
      return `https://apis.map.qq.com/uri/v1/marker?marker=coord:${point.lat},${point.lng};title=${name}&referer=youbian-macau`;
    }
    throw new Error('platform 仅支持 amap / baidu / qq');
  }

  /** 点到点路线链接 */
  function routeLink(from, to, platform) {
    checkPoint(from);
    checkPoint(to);
    const fromName = enc(from.name);
    const toName = enc(to.name);
    const city = enc(from.city || to.city || '澳门');
    if (platform === 'amap') {
      return `https://uri.amap.com/navigation?from=${from.lng},${from.lat},${fromName}&to=${to.lng},${to.lat},${toName}&mode=car&policy=1&src=youbian-macau&callnative=1`;
    }
    if (platform === 'baidu') {
      const f = gcj02ToBd09(from.lng, from.lat);
      const t = gcj02ToBd09(to.lng, to.lat);
      return `https://api.map.baidu.com/direction?origin=${f.lat},${f.lng}&destination=${t.lat},${t.lng}&mode=driving&region=${city}&output=html&coord_type=bd09ll&src=youbian-macau`;
    }
    if (platform === 'qq') {
      return `https://apis.map.qq.com/uri/v1/routeplan?type=drive&from=${fromName}&fromcoord=${from.lat},${from.lng}&to=${toName}&tocoord=${to.lat},${to.lng}&referer=youbian-macau&policy=1`;
    }
    throw new Error('platform 仅支持 amap / baidu / qq');
  }

  /** 多点串联路线（途经点） */
  function multiStopLink(points, platform) {
    if (!Array.isArray(points) || points.length < 2) {
      throw new Error('多点串联至少需要 2 个点位');
    }
    points.forEach(checkPoint);
    const from = points[0];
    const to = points[points.length - 1];
    const via = points.slice(1, -1);
    if (platform === 'amap') {
      const viaStr = via.map(p => `${p.lng},${p.lat},${enc(p.name)}`).join(';');
      return `https://uri.amap.com/navigation?from=${from.lng},${from.lat},${enc(from.name)}&to=${to.lng},${to.lat},${enc(to.name)}&via=${viaStr}&mode=car&policy=1&src=youbian-macau&callnative=1`;
    }
    if (platform === 'baidu') {
      const f = gcj02ToBd09(from.lng, from.lat);
      const t = gcj02ToBd09(to.lng, to.lat);
      const v = via.map(p => { const b = gcj02ToBd09(p.lng, p.lat); return `${b.lat},${b.lng}`; }).join('|');
      return `https://api.map.baidu.com/direction?origin=${f.lat},${f.lng}&destination=${t.lat},${t.lng}&waypoints=${v}&mode=driving&region=${enc('澳门')}&output=html&coord_type=bd09ll&src=youbian-macau`;
    }
    if (platform === 'qq') {
      const v = via.map(p => `${p.lat},${p.lng}`).join(';');
      return `https://apis.map.qq.com/uri/v1/routeplan?type=drive&from=${enc(from.name)}&fromcoord=${from.lat},${from.lng}&to=${enc(to.name)}&tocoord=${to.lat},${to.lng}&via=${v}&referer=youbian-macau`;
    }
    throw new Error('platform 仅支持 amap / baidu / qq');
  }

  /**
   * 关键词搜索链接（美食/购物/摄影点位无坐标时使用）
   * @param {string} keyword 搜索关键词
   * @param {string} platform amap / baidu / qq
   * @param {string} [city] 城市/地区名，默认「澳门」
   */
  function searchLink(keyword, platform, city) {
    if (!keyword || typeof keyword !== 'string' || !keyword.trim()) throw new Error('keyword 不能为空');
    const kw = enc(keyword);
    const region = enc(city || '澳门');
    if (platform === 'amap') {
      return `https://uri.amap.com/search?keyword=${kw}&city=${region}&src=youbian-macau&callnative=1`;
    }
    if (platform === 'baidu') {
      return `https://map.baidu.com/search/${kw}/?region=${region}&output=html`;
    }
    if (platform === 'qq') {
      return `https://apis.map.qq.com/uri/v1/search?keyword=${kw}&region=${region}&referer=youbian-macau`;
    }
    throw new Error('platform 仅支持 amap / baidu / qq');
  }

  /** 按地名归属选择地图 region（本篇统一「澳门」） */
  function regionOf(/* name */) {
    return '澳门';
  }

  /** 一次性返回三平台单点链接 */
  function buildAll(point) {
    return {
      amap: pointLink(point, 'amap'),
      baidu: pointLink(point, 'baidu'),
      qq: pointLink(point, 'qq'),
      order: ['amap', 'baidu', 'qq']
    };
  }

  return {
    GCJ_BBOX: PROV_BBOX,
    checkPoint,
    validatePoint,
    gcj02ToBd09,
    bd09ToGcj02,
    pointLink,
    routeLink,
    multiStopLink,
    searchLink,
    regionOf,
    buildAll
  };
});
