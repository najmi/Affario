export function assertDeploymentApiUrl(phase, environment = process.env) {
  const markers = [environment.APP_ENV, environment.DEPLOYMENT_ENV, environment.NODE_ENV]
    .map((value) => value?.trim().toLowerCase());
  if (markers.some((value) => value && !['development', 'test', 'staging', 'production'].includes(value))) {
    throw new Error('Unsupported application environment.');
  }
  const deployed = ['phase-production-build', 'phase-production-server'].includes(phase)
    || markers.some((value) => value === 'staging' || value === 'production');
  if (!deployed) return;

  const value = environment.NEXT_PUBLIC_AFFARIO_API_BASE_URL;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (!value || !value.startsWith('https://') || /[\s\\]/.test(value) || url.protocol !== 'https:'
      || url.username || url.password || url.search || url.hash
      || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host)
      || /^[\d.]+$/.test(host)
      || /(^|\.)(localhost|local|internal|test|invalid)$/.test(host)) {
      throw new Error('Unsafe URL');
    }
  } catch {
    throw new Error('Deployment requires NEXT_PUBLIC_AFFARIO_API_BASE_URL with an explicit HTTPS, non-local DNS API address (no credentials, query or fragment).');
  }
}
