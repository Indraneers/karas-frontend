import { freshToken, renewToken } from '@/features/auth/utils/session';
import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { toApiError } from './api-error';

export const client = (() => {
  const instance = axios.create({
    baseURL: import.meta.env.VITE_BACKEND_API_URL,
    headers: {
      Accept: "application/json, text/plain, */*"
    }
  });


  instance.interceptors.request.use(
    async (config) => {
      const token = await freshToken();
      if (token) {
        // Attach token to the Authorization header
        config.headers['Authorization'] = `Bearer ${ token }`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error?.config;
      if (error?.response?.status === 401 && config && !config._retried) {
        config._retried = true;
        const token = await renewToken();
        if (token) {
          config.headers['Authorization'] = `Bearer ${ token }`;
          return instance(config);
        }
      }
      return Promise.reject(error);
    }
  );

  return instance;
})();

export const request = async(options: AxiosRequestConfig) => {
  const onSuccess = (response: AxiosResponse) => {
    return response?.data;
  };

  const onError = (error: unknown) => Promise.reject(toApiError(error));

  return client(options).then(onSuccess).catch(onError);
};