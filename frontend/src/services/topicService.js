import api from "@/lib/axios";

export async function getTopics(gradeId = null) {
  const params = {};
  if (gradeId !== null && gradeId !== undefined && gradeId !== "") {
    params.grade_id = gradeId;
  }

  const response = await api.get("/topics", {
    params,
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function getTopicById(topicId) {
  const response = await api.get(`/topics/${topicId}`, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data;
}
