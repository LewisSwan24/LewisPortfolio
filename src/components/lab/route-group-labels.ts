// Display names for the route groups field data and error reports are counted under.
export const ROUTE_GROUP_LABELS: Record<string, { en: string; zh: string; path: string }> = {
  home: { en: "Home", zh: "首页", path: "/" },
  projects: { en: "Projects", zh: "项目", path: "/projects" },
  case: { en: "Case pages", zh: "案例页", path: "/projects/*" },
  hire: { en: "Hire & CV", zh: "招聘与简历", path: "/hire" },
  lab: { en: "UI Lab", zh: "UI 实验室", path: "/lab" },
  blog: { en: "Blog", zh: "博客", path: "/blog/*" },
  brief: { en: "Briefs", zh: "简报", path: "/brief/*" },
  other: { en: "Other pages", zh: "其他页面", path: "" },
};
