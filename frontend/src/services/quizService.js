import api from "@/lib/axios";

export async function getQuizByLesson(lessonId) {
  const response = await api.get(`/quizzes/lessons/${lessonId}`, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function submitQuiz(lessonId, answers) {
  const response = await api.post(`/quizzes/lessons/${lessonId}/submit`, {
    answers,
  });
  return response.data;
}
