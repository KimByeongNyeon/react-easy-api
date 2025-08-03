import React, { useEffect } from "react";
import axios from "axios";
import { useApi, responseFormatters, createApiHook } from "../src/index";

// Axios 인스턴스 생성
const apiClient = axios.create({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeout: 10000,
});

// 데이터 타입 정의
interface User {
  id: number;
  name: string;
  email: string;
  username: string;
}

interface Post {
  id: number;
  title: string;
  body: string;
  userId: number;
}

interface CreatePostPayload {
  title: string;
  body: string;
  userId: number;
}

// 1. 기본 GET 요청 예제
function UserList() {
  const { loading, error, data, execute } = useApi<User[]>({
    endpoint: "/users",
    method: "GET",
    axiosInstance: apiClient,
    enableLogging: true,
  });

  useEffect(() => {
    execute();
  }, [execute]);

  if (loading) return <div>사용자 목록 로딩 중...</div>;
  if (error) return <div>에러 발생: {error.message}</div>;
  if (!data) return <div>데이터가 없습니다</div>;

  return (
    <div>
      <h2>사용자 목록</h2>
      <ul>
        {data.map((user) => (
          <li key={user.id}>
            {user.name} ({user.email})
          </li>
        ))}
      </ul>
    </div>
  );
}

// 2. POST 요청 예제
function CreatePost() {
  const { loading, error, data, execute } = useApi<Post, CreatePostPayload>({
    endpoint: "/posts",
    method: "POST",
    axiosInstance: apiClient,
    onSuccess: (newPost) => {
      console.log("포스트 생성 성공:", newPost);
      alert(`포스트 "${newPost.title}"이 생성되었습니다!`);
    },
    onError: (error) => {
      console.error("포스트 생성 실패:", error);
    },
    enableLogging: true,
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    await execute({
      title: formData.get("title") as string,
      body: formData.get("body") as string,
      userId: 1,
    });
  };

  return (
    <div>
      <h2>새 포스트 작성</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label>제목:</label>
          <input
            name="title"
            type="text"
            placeholder="포스트 제목"
            required
            style={{ margin: "5px", padding: "5px", width: "300px" }}
          />
        </div>
        <div>
          <label>내용:</label>
          <textarea
            name="body"
            placeholder="포스트 내용"
            required
            rows={4}
            style={{ margin: "5px", padding: "5px", width: "300px" }}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          style={{ margin: "5px", padding: "10px 20px" }}
        >
          {loading ? "생성 중..." : "포스트 생성"}
        </button>
      </form>

      {error && (
        <div style={{ color: "red", marginTop: "10px" }}>
          에러: {error.message}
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
          <h3>생성된 포스트:</h3>
          <p>
            <strong>제목:</strong> {data.title}
          </p>
          <p>
            <strong>내용:</strong> {data.body}
          </p>
          <p>
            <strong>ID:</strong> {data.id}
          </p>
        </div>
      )}
    </div>
  );
}

// 3. createApiHook 사용 예제
const usePostApi = createApiHook<Post>({
  method: "GET",
  axiosInstance: apiClient,
  enableLogging: true,
});

function PostDetail({ postId }: { postId: number }) {
  const { loading, error, data, execute } = usePostApi(`/posts/${postId}`);

  useEffect(() => {
    execute();
  }, [execute, postId]);

  if (loading) return <div>포스트 로딩 중...</div>;
  if (error) return <div>에러: {error.message}</div>;
  if (!data) return <div>포스트를 찾을 수 없습니다</div>;

  return (
    <div
      style={{ margin: "20px 0", padding: "15px", border: "1px solid #ddd" }}
    >
      <h3>{data.title}</h3>
      <p>{data.body}</p>
      <small>
        Post ID: {data.id} | User ID: {data.userId}
      </small>
    </div>
  );
}

// 4. 메인 앱 컴포넌트
function App() {
  return (
    <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
      <h1>Easy Axios 라이브러리 사용 예제</h1>

      <UserList />

      <hr style={{ margin: "30px 0" }} />

      <CreatePost />

      <hr style={{ margin: "30px 0" }} />

      <h2>포스트 상세보기</h2>
      <PostDetail postId={1} />
      <PostDetail postId={2} />
    </div>
  );
}

export default App;
