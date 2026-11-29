import crypto from 'crypto';

export function cookieValue(cookie = '', name = '') {
  const escaped = String(name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return '';
  const match = String(cookie || '').match(new RegExp(`(?:^|[;\\s])${escaped}=([^;\\r\\n]*)`, 'i'));
  return match ? match[1].trim() : '';
}

/**
 * 网页账号身份指纹。_U 是 Bing / Rewards 的登录身份 Cookie，
 * 同一账号重新抓取 Cookie 时通常保持不变，切换账号时一定变化。
 */
export function webIdentityKey(cookie = '') {
  const userId = cookieValue(cookie, '_U');
  if (!userId) return '';
  return crypto.createHash('sha256').update(userId).digest('hex');
}

/**
 * 搜索等级配额：中国大陆等级会员 15、银牌 30、金牌 60 保留命名；
 * 其余正数（美区 50、国区 200 等）一律认官网返回的实际配额，
 * 按官网 max 执行，进度停滞由搜索停滞守卫兜底，不再因不在档位表内而跳过。
 */
export function searchTierFromMax(max) {
  const quota = Number(max);
  if (!Number.isFinite(quota) || quota <= 0) return null;
  if (quota === 15) return { code: 'member', label: '会员', max: 15 };
  if (quota === 30) return { code: 'silver', label: '银牌', max: 30 };
  if (quota === 60) return { code: 'gold', label: '金牌', max: 60 };
  return { code: 'official', label: '官网配额', max: quota };
}

export function extractAccountDisplayName(payload) {
  const candidates = [
    payload?.userName,
    payload?.displayName,
    payload?.name,
    payload?.email,
    payload?.user?.userName,
    payload?.user?.displayName,
    payload?.user?.name,
    payload?.user?.email,
    payload?.profile?.userName,
    payload?.profile?.displayName,
    payload?.profile?.name,
    payload?.account?.userName,
    payload?.account?.displayName,
    payload?.account?.name
  ];
  return candidates
    .map(value => String(value || '').trim())
    .find(Boolean) || '';
}

export function accountNamesLikelyMatch(left, right) {
  const normalize = (value) => String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[._-]+/g, '');
  const a = normalize(left);
  const b = normalize(right);
  if (!a || !b) return null;
  if (a === b) return true;
  const aIsEmail = a.includes('@');
  const bIsEmail = b.includes('@');
  if (aIsEmail !== bIsEmail) return null;
  if (aIsEmail && bIsEmail) {
    const localA = a.split('@')[0];
    const localB = b.split('@')[0];
    return localA === localB;
  }
  if (/[\u4e00-\u9fff]/.test(a) || /[\u4e00-\u9fff]/.test(b)) {
    const sortedA = Array.from(a).sort().join('');
    const sortedB = Array.from(b).sort().join('');
    if (sortedA === sortedB) return true;
  }
  return Math.min(a.length, b.length) >= 2 && (a.includes(b) || b.includes(a));
}

/**
 * 网页端 Cookie 与移动端 Token 是否明显属于不同账号。
 * DAPI 与网页端偶尔有同步延迟，所以只把超过 100 分的差异视为绑定错误。
 */
export function isBalanceMismatch(webBalance, mobileBalance, threshold = 100) {
  if (webBalance === null || webBalance === undefined || webBalance === ''
    || mobileBalance === null || mobileBalance === undefined || mobileBalance === '') {
    return false;
  }
  const web = Number(webBalance);
  const mobile = Number(mobileBalance);
  return Number.isFinite(web) && Number.isFinite(mobile)
    && web >= 0 && mobile >= 0
    && Math.abs(web - mobile) > Math.max(0, Number(threshold) || 0);
}

/**
 * 可选数字转换：null/undefined/空串必须保持 null。
 * 直接使用 Number(null) 会得到 0，曾导致网页余额读取失败时被误判为真实 0 分，
 * 进而把正常的移动端 Token 误报成绑定到了其他账号。
 */
export function toOptionalFiniteNumber(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
