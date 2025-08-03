import React, { useState } from "react";
import axios from "axios";
import {
  useApi,
  responseFormatters,
  createApiHook,
  type RequestConfig,
  type ApiResponse,
} from "../src/index";

// Axios 인스턴스 with interceptors
const apiClient = axios.create({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeout: 10000,
});

// Request interceptor
apiClient.interceptors.request.use((config) => {
  console.log("🚀 Request:", config.method?.toUpperCase(), config.url);
  config.headers.Authorization = "Bearer fake-token";
  return config;
});

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    console.log("✅ Response:", response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error("❌ Error:", error.response?.status, error.config?.url);
    return Promise.reject(error);
  }
);

// 복잡한 응답 타입
interface ApiResponseWrapper<T> {
  data: T;
  success: boolean;
  message: string;
  timestamp: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  address: {
    city: string;
    zipcode: string;
  };
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// 1. 응답 포맷터 사용 예제
function UserWithFormatter() {
  const { loading, error, data, execute } = useApi<User[], User[]>({
    endpoint: "/users",
    axiosInstance: apiClient,
    // 커스텀 응답 포맷터
    responseFormatter: (rawData: User[]) => {
      console.log("📝 Formatting response data...");
      return rawData.map((user) => ({
        ...user,
        displayName: `${user.name} (${user.address.city})`,
      })) as any;
    },
    onSuccess: (formattedData) => {
      console.log("🎉 Formatted data received:", formattedData.length, "users");
    },
    enableLogging: true,
  });

  return (
    <div>
      <h3>응답 포맷터 사용 예제</h3>
      <button onClick={() => execute()}>
        {loading ? "로딩 중..." : "사용자 목록 가져오기"}
      </button>

      {error && <div style={{ color: "red" }}>에러: {error.message}</div>}

      {data && (
        <ul>
          {data.map((user: any) => (
            <li key={user.id}>
              {user.displayName} - {user.email}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// 2. 동적 요청 설정 예제
function DynamicRequest() {
  const [userId, setUserId] = useState("1");
  const [timeout, setTimeout] = useState(5000);

  const { loading, error, data, execute } = useApi<User>({
    endpoint: "/users/1", // 기본 엔드포인트
    axiosInstance: apiClient,
    enableLogging: true,
  });

  const handleFetch = () => {
    const config: RequestConfig = {
      url: `/users/${userId}`,
      timeout: timeout,
      headers: {
        "X-Custom-Header": "dynamic-request",
      },
      params: {
        timestamp: Date.now(),
      },
    };

    execute(undefined, config);
  };

  return (
    <div style={{ margin: "20px 0" }}>
      <h3>동적 요청 설정 예제</h3>

      <div style={{ marginBottom: "10px" }}>
        <label>사용자 ID: </label>
        <input
          type="number"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          min="1"
          max="10"
        />
      </div>

      <div style={{ marginBottom: "10px" }}>
        <label>타임아웃 (ms): </label>
        <input
          type="number"
          value={timeout}
          onChange={(e) => setTimeout(Number(e.target.value))}
          min="1000"
          step="1000"
        />
      </div>

      <button onClick={handleFetch} disabled={loading}>
        {loading ? "로딩 중..." : "사용자 정보 가져오기"}
      </button>

      {error && (
        <div style={{ color: "red", marginTop: "10px" }}>
          에러: {error.message}
          {error.status && ` (상태 코드: ${error.status})`}
        </div>
      )}

      {data && (
        <div
          style={{
            marginTop: "10px",
            padding: "10px",
            border: "1px solid #ccc",
          }}
        >
          <h4>{data.name}</h4>
          <p>이메일: {data.email}</p>
          <p>
            주소: {data.address.city}, {data.address.zipcode}
          </p>
        </div>
      )}
    </div>
  );
}

// 3. 에러 처리 및 재시도 예제
function ErrorHandlingExample() {
  const [shouldFail, setShouldFail] = useState(false);

  const { loading, error, data, execute, reset } = useApi<any>({
    endpoint: shouldFail ? "/invalid-endpoint" : "/users/1",
    axiosInstance: apiClient,
    onError: (error) => {
      console.error("🔥 API 에러 발생:", error);

      // 특정 에러에 대한 처리
      if (error.status === 404) {
        console.log("📝 404 에러: 리소스를 찾을 수 없습니다.");
      } else if (error.code === "NETWORK_ERROR") {
        console.log("🌐 네트워크 에러: 연결을 확인해주세요.");
      }
    },
    enableLogging: true,
  });

  const handleTest = () => {
    execute();
  };

  const handleReset = () => {
    reset();
    console.log("🔄 상태가 초기화되었습니다.");
  };

  return (
    <div style={{ margin: "20px 0" }}>
      <h3>에러 처리 및 재시도 예제</h3>

      <div style={{ marginBottom: "10px" }}>
        <label>
          <input
            type="checkbox"
            checked={shouldFail}
            onChange={(e) => setShouldFail(e.target.checked)}
          />
          실패하는 요청 시뮬레이션
        </label>
      </div>

      <button onClick={handleTest} disabled={loading}>
        {loading ? "요청 중..." : "API 요청 테스트"}
      </button>

      <button onClick={handleReset} style={{ marginLeft: "10px" }}>
        상태 초기화
      </button>

      {error && (
        <div
          style={{
            color: "red",
            marginTop: "10px",
            padding: "10px",
            border: "1px solid red",
            borderRadius: "4px",
            backgroundColor: "#ffe6e6",
          }}
        >
          <strong>에러 정보:</strong>
          <br />
          메시지: {error.message}
          <br />
          상태 코드: {error.status || "N/A"}
          <br />
          에러 코드: {error.code || "N/A"}
        </div>
      )}

      {data && (
        <div
          style={{
            marginTop: "10px",
            padding: "10px",
            border: "1px solid green",
            borderRadius: "4px",
            backgroundColor: "#e6ffe6",
          }}
        >
          <strong>성공!</strong>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

// 4. 메인 고급 예제 앱
function AdvancedApp() {
  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h1>Easy Axios 고급 사용법 예제</h1>

      <UserWithFormatter />

      <hr style={{ margin: "30px 0" }} />

      <DynamicRequest />

      <hr style={{ margin: "30px 0" }} />

      <ErrorHandlingExample />
    </div>
  );
}

export default AdvancedApp;
