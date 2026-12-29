import api from "@/lib/axios";

let gradesRequestPromise = null;

export function getGradeHref(slug) {
  const normalized = String(slug || "").replace(/^\/+/, "");
  return `/${normalized}`;
}

export async function getGrades({ force = false } = {}) {
  if (!force && gradesRequestPromise) {
    return gradesRequestPromise;
  }

  gradesRequestPromise = api
    .get("/grades", {
      skipAuth: true,
      skipAuthRefresh: true,
    })
    .then((response) => response.data)
    .catch((error) => {
      gradesRequestPromise = null;
      throw error;
    });

  return gradesRequestPromise;
}

export async function getGradeById(gradeId) {
  const response = await api.get(`/grades/${gradeId}`, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data;
}
