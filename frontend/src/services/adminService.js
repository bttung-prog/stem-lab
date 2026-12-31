import api from "@/lib/axios";
import { SIMULATION_REGISTRY } from "@/components/simulations/registry";

// Built-in vector illustration keys supported by ExperimentIllustration in SubjectIcons.jsx
export const LESSON_ILLUSTRATION_KEYS = [
  { key: "measurement", label: "Phép đo (Thước, nhiệt kế, đồng hồ)" },
  { key: "phase-change", label: "Sự chuyển thể của chất" },
  { key: "force-spring", label: "Lực và lò xo" },
  { key: "oxygen-air", label: "Oxygen và không khí" },
  { key: "separation", label: "Hòa tan và tách chất" },
  { key: "microscope", label: "Kính hiển vi" },
  { key: "cells", label: "Quan sát tế bào" },
  { key: "microbes", label: "Vi khuẩn và nguyên sinh vật" },
  { key: "symmetry", label: "Tính đối xứng (Toán)" },
  { key: "probability", label: "Xác suất thực nghiệm" },
  { key: "speed-graph", label: "Đồ thị tốc độ" },
  { key: "sound-wave", label: "Sóng âm" },
  { key: "light-mirror", label: "Ánh sáng và gương phẳng" },
  { key: "electromagnet", label: "Nam châm điện" },
  { key: "bohr-atom", label: "Nguyên tử Bohr" },
  { key: "molecule-bond", label: "Liên kết phân tử" },
  { key: "photosynthesis", label: "Quang hợp" },
  { key: "cellular-respiration", label: "Hô hấp tế bào" },
  { key: "plant-water", label: "Vận chuyển nước ở thực vật" },
  { key: "triangle-concurrency", label: "Tam giác đồng quy" },
  { key: "prism-3d", label: "Hình lăng trụ 3D" },
  { key: "density-measure", label: "Đo khối lượng riêng" },
  { key: "liquid-pressure", label: "Áp suất chất lỏng" },
  { key: "archimedes", label: "Lực đẩy Archimedes" },
  { key: "lever-moment", label: "Moment và đòn bẩy" },
  { key: "simple-circuit", label: "Mạch điện đơn giản" },
  { key: "thermal-expansion", label: "Nở vì nhiệt" },
  { key: "mass-conservation", label: "Bảo toàn khối lượng" },
  { key: "solution-rate", label: "Tốc độ hòa tan" },
  { key: "ph-scale", label: "Thang pH (Acid - Base)" },
  { key: "gear-mechanism", label: "Truyền động bánh răng" },
  { key: "orthographic-view", label: "Hình chiếu vuông góc" },
  { key: "linear-graph", label: "Đồ thị hàm số bậc nhất" },
  { key: "thales-theorem", label: "Định lí Thales" },
  { key: "pythagore-similar", label: "Pythagore và tam giác đồng dạng" },
  { key: "mechanical-energy", label: "Cơ năng" },
  { key: "ohm-circuit", label: "Định luật Ohm" },
  { key: "electromagnetic-induction", label: "Cảm ứng điện từ" },
  { key: "optics-lens", label: "Quang học thấu kính" },
  { key: "metal-reactivity", label: "Dãy hoạt động kim loại" },
  { key: "organic-chemistry", label: "Hợp chất hữu cơ" },
  { key: "mendel-genetics", label: "Di truyền Mendel" },
  { key: "dna-helix", label: "Cấu trúc DNA" },
  { key: "cell-division", label: "Nguyên phân và giảm phân" },
  { key: "trig-height", label: "Hệ thức lượng tam giác" },
  { key: "circle-angles", label: "Đường tròn và góc nội tiếp" },
  { key: "parabola-graph", label: "Đồ thị Parabol" },
  { key: "solids-3d", label: "Hình trụ, nón, cầu" },
];

export function getRegisteredSimulationKeys() {
  return Object.keys(SIMULATION_REGISTRY);
}

function cleanParams(rawParams) {
  const params = {};
  for (const [key, value] of Object.entries(rawParams || {})) {
    if (value !== null && value !== undefined && value !== "") {
      params[key] = value;
    }
  }
  return params;
}

export async function getAdminDashboard(days = 7) {
  const response = await api.get("/dashboard", {
    params: cleanParams({ days }),
  });
  return response.data;
}

// Authenticated so backend includes published_lessons_count
export async function getAdminGrades() {
  const response = await api.get("/grades");
  return response.data;
}

export async function createAdminGrade(payload) {
  const response = await api.post("/grades", payload);
  return response.data;
}

export async function updateAdminGrade(id, payload) {
  const response = await api.patch(`/grades/${id}`, payload);
  return response.data;
}

export async function deleteAdminGrade(id) {
  const response = await api.delete(`/grades/${id}`);
  return response.data;
}

export async function getAdminTopics({ gradeId = null, search = "" } = {}) {
  const response = await api.get("/topics", {
    params: cleanParams({
      grade_id: gradeId,
      search: search?.trim(),
    }),
  });
  return response.data;
}

export async function createAdminTopic(payload) {
  const response = await api.post("/topics", payload);
  return response.data;
}

export async function updateAdminTopic(id, payload) {
  const response = await api.patch(`/topics/${id}`, payload);
  return response.data;
}

export async function deleteAdminTopic(id) {
  const response = await api.delete(`/topics/${id}`);
  return response.data;
}

export async function getAdminLessons({
  gradeId = null,
  topicId = null,
  isPublished = "",
  search = "",
} = {}) {
  const response = await api.get("/lessons", {
    params: cleanParams({
      grade_id: gradeId,
      topic_id: topicId,
      is_published: isPublished,
      search: search?.trim(),
    }),
  });
  return response.data;
}

export async function getAdminLessonById(id) {
  const response = await api.get(`/lessons/${id}`);
  return response.data;
}

export async function getAdminLessonStats(id) {
  const response = await api.get(`/lessons/${id}/stats`);
  return response.data;
}

export async function createAdminLesson(payload) {
  const response = await api.post("/lessons", payload);
  return response.data;
}

export async function updateAdminLesson(id, payload) {
  const response = await api.patch(`/lessons/${id}`, payload);
  return response.data;
}

export async function deleteAdminLesson(id) {
  const response = await api.delete(`/lessons/${id}`);
  return response.data;
}

export async function getAdminLessonQuestions(lessonId) {
  const response = await api.get(`/quizzes/lessons/${lessonId}/questions`);
  return response.data;
}

export async function createAdminQuestion(payload) {
  const response = await api.post("/quizzes/questions", payload);
  return response.data;
}

export async function createAdminQuestionsBulk(lessonId, questions) {
  const response = await api.post(
    `/quizzes/lessons/${lessonId}/questions/bulk`,
    { questions },
  );
  return response.data;
}

export async function updateAdminQuestion(id, payload) {
  const response = await api.patch(`/quizzes/questions/${id}`, payload);
  return response.data;
}

export async function deleteAdminQuestion(id) {
  const response = await api.delete(`/quizzes/questions/${id}`);
  return response.data;
}

export async function getAdminAttempts({
  userId = null,
  gradeId = null,
  topicId = null,
  lessonId = null,
  passed = "",
  page = 1,
  perPage = 20,
} = {}) {
  const response = await api.get("/quizzes/attempts", {
    params: cleanParams({
      user_id: userId,
      grade_id: gradeId,
      topic_id: topicId,
      lesson_id: lessonId,
      passed,
      page,
      per_page: perPage,
    }),
  });
  return response.data;
}

export async function getAdminAttemptDetail(attemptId) {
  const response = await api.get(`/quizzes/attempts/${attemptId}`);
  return response.data;
}

export async function getAdminUserAttempts(
  userId,
  { gradeId = null, topicId = null, lessonId = null, page = 1, perPage = 10 } = {},
) {
  const response = await api.get(`/quizzes/users/${userId}/attempts`, {
    params: cleanParams({
      grade_id: gradeId,
      topic_id: topicId,
      lesson_id: lessonId,
      page,
      per_page: perPage,
    }),
  });
  return response.data;
}

export async function getAdminUserAttemptDetail(userId, attemptId) {
  const response = await api.get(
    `/quizzes/users/${userId}/attempts/${attemptId}`,
  );
  return response.data;
}

export async function getAdminUsers({
  search = "",
  role = "",
  status = "",
  page = 1,
  perPage = 20,
} = {}) {
  const response = await api.get("/users", {
    params: cleanParams({
      search: search?.trim(),
      role,
      status,
      page,
      per_page: perPage,
    }),
  });
  return response.data;
}

export async function getAdminUserDetail(userId) {
  const response = await api.get(`/users/${userId}`);
  return response.data;
}

export async function createAdminAccount(payload) {
  const response = await api.post("/users", payload);
  return response.data;
}

export async function updateAdminUserStatus(userId, status) {
  const response = await api.patch(`/users/${userId}/status`, { status });
  return response.data;
}

export async function getAdminUserProgress(
  userId,
  { gradeId = null, topicId = null, completed = "" } = {},
) {
  const response = await api.get(`/lesson-progress/users/${userId}`, {
    params: cleanParams({
      grade_id: gradeId,
      topic_id: topicId,
      completed,
    }),
  });
  return response.data;
}
