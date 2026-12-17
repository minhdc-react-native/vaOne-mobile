/** Có cần khóa lại khi app quay về từ nền không (backgroundAt = lúc ra nền, null = chưa ra nền) */
export const shouldRelock = (
  backgroundAt: number | null,
  now: number,
  timeoutSeconds: number,
) => backgroundAt !== null && now - backgroundAt >= timeoutSeconds * 1000;
