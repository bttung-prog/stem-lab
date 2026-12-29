import api from "@/lib/axios";

export async function getMyProgress({
  gradeId = null,
  topicId = null,
  completed = null,
} = {}) {
  const params = {};
  if (gradeId !== null && gradeId !== undefined && gradeId !== "") {
    params.grade_id = gradeId;
  }
  if (topicId !== null && topicId !== undefined && topicId !== "") {
    params.topic_id = topicId;
  }
  if (typeof completed === "boolean") {
    params.completed = completed ? "true" : "false";
  }

  const response = await api.get("/lesson-progress/me", { params });
  return response.data;
}

export async function getMyLessonProgress(lessonId) {
  const response = await api.get(`/lesson-progress/me/lessons/${lessonId}`);
  return response.data;
}

export async function updateMyLessonProgress(lessonId, payload) {
  const response = await api.patch(
    `/lesson-progress/me/lessons/${lessonId}`,
    payload,
  );
  return response.data;
}
