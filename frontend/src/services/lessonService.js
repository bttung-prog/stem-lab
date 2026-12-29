import api from "@/lib/axios";

export async function getLessons({ topicId = null } = {}) {
  const params = {};
  if (topicId !== null && topicId !== undefined && topicId !== "") {
    params.topic_id = topicId;
  }

  const response = await api.get("/lessons", { params });
  return response.data;
}

export async function getLessonBySlug(slug) {
  const response = await api.get(`/lessons/slug/${encodeURIComponent(slug)}`);
  return response.data;
}

export async function getLessonById(lessonId) {
  const response = await api.get(`/lessons/${lessonId}`);
  return response.data;
}
