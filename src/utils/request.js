import axios from 'axios';
import { API_CONFIG } from './config';

const getBaseURL = () => {
  // 开发环境使用 Vite 代理
  if (import.meta.env.DEV) {
    return API_CONFIG.baseURL.dev;
  }
  
  // 生产环境直接使用目标域名（匹配代理后的路径）
  return API_CONFIG.baseURL.prod;
};

const service = axios.create({
  baseURL: getBaseURL(),
  timeout: 30000,
});
// 请求拦截器
service.interceptors.request.use(
  (config) => {
    // 添加模拟浏览器请求的 headers（匹配 Vite 代理配置）
    config.headers['Referer'] = API_CONFIG.headers.referer;
    config.headers['User-Agent'] = API_CONFIG.headers.userAgent;
    config.headers['cookie'] = API_CONFIG.headers.cookie;
    
    // 移除 origin header 以避免 CORS 问题
    delete config.headers['origin'];
    
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    console.error('Response error:', error);
    return Promise.reject(error);
  }
);

export default service;