import { useCallback, useState } from "react";
import { AxiosInstance, AxiosResponse, AxiosError } from "axios";

/**
 * API 요청에 대한 커스텀 설정을 정의하는 인터페이스
 */
export interface RequestConfig {
  url?: string;
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
  timeout?: number;
}

/**
 * API 에러 정보를 담는 인터페이스
 */
export interface ApiError {
  message: string;
  status?: number;
  code?: string;
  details?: unknown;
}

/**
 * 응답 데이터를 변환하는 함수 타입
 */
export type ResponseFormatter<T, R = T> = (data: T) => R;

/**
 * useApi 훅의 설정 옵션
 */
export interface UseApiOptions<T, R = T> {
  endpoint: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  axiosInstance: AxiosInstance;
  responseFormatter?: ResponseFormatter<T, R>;
  onSuccess?: (data: R) => void;
  onError?: (error: ApiError) => void;
  enableLogging?: boolean;
}

/**
 * useApi 훅의 반환 타입
 */
export interface UseApiReturn<T, P = void> {
  loading: boolean;
  error: ApiError | null;
  data: T | null;
  execute: (payload?: P, config?: RequestConfig) => Promise<T | null>;
  reset: () => void;
}

/**
 * Axios 에러를 ApiError로 변환하는 함수
 */
const transformAxiosError = (error: AxiosError): ApiError => {
  if (error.response) {
    // 서버 응답이 있는 경우
    const responseData = error.response.data as any;
    return {
      message: responseData?.message || error.message,
      status: error.response.status,
      code: responseData?.code || error.code,
      details: error.response.data,
    };
  } else if (error.request) {
    // 요청이 전송되었지만 응답이 없는 경우
    return {
      message: "네트워크 오류가 발생했습니다.",
      code: "NETWORK_ERROR",
      details: error.request,
    };
  } else {
    // 요청 설정 중 오류가 발생한 경우
    return {
      message: error.message,
      code: "REQUEST_ERROR",
      details: error,
    };
  }
};

/**
 * API 요청을 처리하는 커스텀 훅
 * @template T - API 응답 데이터의 타입
 * @template P - API 요청 페이로드의 타입 (기본값: void)
 * @template R - 변환된 응답 데이터의 타입 (기본값: T)
 */
export const useApi = <T, P = void, R = T>(
  options: UseApiOptions<T, R>
): UseApiReturn<R, P> => {
  const {
    endpoint,
    method = "GET",
    axiosInstance,
    responseFormatter,
    onSuccess,
    onError,
    enableLogging = false,
  } = options;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [data, setData] = useState<R | null>(null);

  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setData(null);
  }, []);

  const execute = useCallback(
    async (payload?: P, config?: RequestConfig): Promise<R | null> => {
      setLoading(true);
      setError(null);

      try {
        const url = config?.url || endpoint;
        const headers = config?.headers || {};
        const params = config?.params;
        const timeout = config?.timeout;

        let response: AxiosResponse<T>;

        // HTTP 메서드에 따른 API 요청 실행
        switch (method) {
          case "GET":
            response = await axiosInstance.get<T>(url, {
              headers,
              params,
              timeout,
            });
            break;
          case "POST":
            response = await axiosInstance.post<T>(url, payload, {
              headers,
              timeout,
            });
            break;
          case "PUT":
            response = await axiosInstance.put<T>(url, payload, {
              headers,
              params,
              timeout,
            });
            break;
          case "PATCH":
            response = await axiosInstance.patch<T>(url, payload, {
              headers,
              params,
              timeout,
            });
            break;
          case "DELETE":
            response = await axiosInstance.delete<T>(url, {
              headers,
              data: payload,
              timeout,
            });
            break;
        }

        if (enableLogging) {
          console.log(`[API] ${method} ${url} - Response:`, response.data);
        }

        // 응답 데이터 변환
        const transformedData = responseFormatter
          ? responseFormatter(response.data)
          : (response.data as unknown as R);

        setData(transformedData);
        setError(null);

        // 성공 콜백 실행
        onSuccess?.(transformedData);

        return transformedData;
      } catch (err) {
        const apiError = transformAxiosError(err as AxiosError);

        if (enableLogging) {
          console.error(`[API] ${method} ${endpoint} - Error:`, apiError);
        }

        setError(apiError);
        setData(null);

        // 에러 콜백 실행
        onError?.(apiError);

        return null;
      } finally {
        setLoading(false);
      }
    },
    [
      endpoint,
      method,
      axiosInstance,
      responseFormatter,
      onSuccess,
      onError,
      enableLogging,
    ]
  );

  return { loading, error, data, execute, reset };
};

/**
 * 공통 응답 형식을 처리하는 헬퍼 함수들
 */
export const responseFormatters = {
  // 표준 API 응답 형식 { data: T, message: string, success: boolean }
  standard: <T>(response: { data: T; message: string; success: boolean }) =>
    response.data,

  // FastAPI 응답 형식 처리
  fastApi: <T>(response: T | { error: string }) => {
    if (
      typeof response === "object" &&
      response !== null &&
      "error" in response
    ) {
      throw new Error(response.error);
    }
    return response;
  },

  // 페이지네이션 응답 처리
  paginated: <T>(response: {
    items: T[];
    total: number;
    page: number;
    size: number;
  }) => response,

  // 배열 데이터 추출
  arrayData: <T>(response: { results: T[] }) => response.results,
};

/**
 * 자주 사용되는 API 패턴을 위한 헬퍼 함수들
 */
export const createApiHook = <T, P = void, R = T>(
  baseOptions: Omit<UseApiOptions<T, R>, "endpoint">
) => {
  return (
    endpoint: string,
    additionalOptions?: Partial<UseApiOptions<T, R>>
  ) => {
    return useApi<T, P, R>({
      ...baseOptions,
      ...additionalOptions,
      endpoint,
    });
  };
};

/**
 * 사용 예시를 위한 타입 정의들
 */
export interface User {
  id: number;
  name: string;
  email: string;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface CreateUserPayload {
  name: string;
  email: string;
}
