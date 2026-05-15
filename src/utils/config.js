const BASE_URL = 'https://jzsc.mohurd.gov.cn/APi';
const TARGET_URL = 'https://jzsc.mohurd.gov.cn';
const HEADER_REFERE = 'https://jzsc.mohurd.gov.cn/data/person';
const HEADER_USER_AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36';
const HEADER_COOKIE = 'Hm_lvt_b1b4b9ea61b6f1627192160766a9c55c=1778564102; HMACCOUNT=C7C6FD106B67FB1F; Hm_lpvt_b1b4b9ea61b6f1627192160766a9c55c=1778578780';


// API 配置
export const API_CONFIG = {
  baseURL: {
    dev: '/api',
    prod: BASE_URL
  },
  headers: {
    referer: HEADER_REFERE,
    userAgent: HEADER_USER_AGENT,
    cookie: HEADER_COOKIE
  }
};

// Vite 代理配置
export const VITE_PROXY_CONFIG = {
  target: TARGET_URL,
  changeOrigin: true,
  secure: false,
  rewrite: (path) => path.replace(/^\/api/, '/APi'),
  headers: {
    referer: HEADER_REFERE,
    'user-agent': HEADER_USER_AGENT,
    cookie: HEADER_COOKIE
  }
};