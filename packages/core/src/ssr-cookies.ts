/**
 * 浏览器运行时写入可供 SSR 读取的非 HttpOnly Cookie（SameSite=Lax; Path=/）。
 * 在 SSR 或受限测试 DOM 环境下安全降级。
 */
export function writeSsrCookie(name: string, value: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const trimmed = value.trim();
  if (!trimmed) return;
  try {
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(trimmed)}; SameSite=Lax; Path=/`;
  } catch {
    // 忽略测试环境或受限宿主中的 Cookie 写入异常
  }
}
