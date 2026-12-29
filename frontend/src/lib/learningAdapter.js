const SUBJECT_THEMES = {
  khtn: {
    visualId: "khtn",
    shortLabelPrefix: "KHTN",
    topBarClass: "bg-primary",
    badgeClass: "bg-primary-light text-primary-dark",
    iconWrapClass: "bg-primary-light text-primary",
    bannerClass: "from-emerald-50/95 via-green-50/50 to-surface",
    ctaClass: "bg-primary text-white hover:bg-primary-hover",
  },
  "cong-nghe": {
    visualId: "cong-nghe",
    shortLabelPrefix: "Công nghệ",
    topBarClass: "bg-teal-600",
    badgeClass: "bg-teal-100 text-teal-800",
    iconWrapClass: "bg-teal-100 text-teal-700",
    bannerClass: "from-teal-50/95 via-cyan-50/50 to-surface",
    ctaClass: "bg-teal-600 text-white hover:bg-teal-700",
  },
  toan: {
    visualId: "toan",
    shortLabelPrefix: "Toán",
    topBarClass: "bg-violet-600",
    badgeClass: "bg-violet-100 text-violet-800",
    iconWrapClass: "bg-violet-100 text-violet-600",
    bannerClass: "from-violet-50/95 via-purple-50/50 to-surface",
    ctaClass: "bg-violet-600 text-white hover:bg-violet-700",
  },
};

export function inferSubjectVisualId(slugOrName) {
  const normalized = String(slugOrName || "").toLowerCase();
  if (
    normalized.includes("khoa-hoc") ||
    normalized.includes("khtn") ||
    normalized.includes("khoa học")
  ) {
    return "khtn";
  }
  if (
    normalized.includes("cong-nghe") ||
    normalized.includes("công nghệ")
  ) {
    return "cong-nghe";
  }
  if (normalized.includes("toan") || normalized.includes("toán")) {
    return "toan";
  }
  return "khtn";
}

export function extractGradeNumber(gradeOrSlug) {
  const raw = String(gradeOrSlug || "").trim();
  const match = /^lop-(\d+)$/i.exec(raw);
  if (match) return match[1];
  const digits = /\d+/.exec(raw);
  return digits ? digits[0] : raw;
}

export function findGradeInList(grades, gradeParam) {
  if (!Array.isArray(grades) || !gradeParam) return null;
  const raw = String(gradeParam).trim().toLowerCase();
  const expectedSlug = raw.startsWith("lop-") ? raw : `lop-${raw}`;

  return (
    grades.find((g) => String(g.slug || "").toLowerCase() === expectedSlug) ||
    grades.find((g) => String(g.slug || "").toLowerCase() === raw) ||
    null
  );
}

export function findTopicInList(topics, subjectSlug) {
  if (!Array.isArray(topics) || !subjectSlug) return null;
  const raw = String(subjectSlug).trim().toLowerCase();

  return (
    topics.find((topic) => String(topic.slug || "").toLowerCase() === raw) ||
    null
  );
}

export function mapTopicToSubject(topic, gradeNumber) {
  const visualId = inferSubjectVisualId(topic.slug || topic.name);
  const theme = SUBJECT_THEMES[visualId] || SUBJECT_THEMES.khtn;

  return {
    id: topic.id,
    topicId: topic.id,
    visualId: theme.visualId,
    slug: topic.slug,
    name: topic.name,
    shortLabel: gradeNumber
      ? `${theme.shortLabelPrefix} ${gradeNumber}`
      : topic.name,
    description: topic.description || "",
    highlights: Array.isArray(topic.highlights) ? topic.highlights : [],
    topBarClass: theme.topBarClass,
    badgeClass: theme.badgeClass,
    iconWrapClass: theme.iconWrapClass,
    bannerClass: theme.bannerClass,
    ctaClass: theme.ctaClass,
    orderIndex: topic.order_index ?? 0,
  };
}

export function mapLessonToExperiment(lesson) {
  const rawActivities = Array.isArray(lesson.activities)
    ? lesson.activities
    : [];

  const activities = rawActivities.map((act, index) => ({
    id: act.id || `activity-${index + 1}`,
    title: act.title || `Hoạt động ${index + 1}`,
    description: act.description || "",
    simulationKey: act.simulation_key || null,
  }));

  const simulationKey =
    activities.find((act) => Boolean(act.simulationKey))?.simulationKey ||
    lesson.slug;

  return {
    id: simulationKey,
    lessonId: lesson.id,
    topicId: lesson.topic_id,
    slug: lesson.slug,
    simulationKey,
    title: lesson.title,
    description: lesson.description || "",
    thumbnail: lesson.thumbnail || null,
    illustration: lesson.thumbnail || "measurement",
    objectives: Array.isArray(lesson.objectives) ? lesson.objectives : [],
    theory: Array.isArray(lesson.theory_content) ? lesson.theory_content : [],
    materials: Array.isArray(lesson.tools_materials)
      ? lesson.tools_materials
      : [],
    activities,
    isPublished: Boolean(lesson.is_published),
    orderIndex: lesson.order_index ?? 0,
  };
}

export function isImageUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  );
}
