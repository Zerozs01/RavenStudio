/** @format */

export const debugLog = (...args) => {
  if (import.meta.env.DEV) {
    console.log(...args);
  }
};

export const measureTime = async (label, fn) => {
  if (!import.meta.env.DEV) return await fn();
  const start = performance.now();
  try {
    const result = await fn();
    const duration = performance.now() - start;
    // Log things over 50ms as info, others as debug
    if (duration > 50) {
      console.log(`⏱️ [Performance] ${label} took ${duration.toFixed(2)}ms`);
    } else {
      console.debug(`⏱️ [Performance] ${label} took ${duration.toFixed(2)}ms`);
    }
    return result;
  } catch (err) {
    const duration = performance.now() - start;
    console.error(
      `❌ [Performance] ${label} FAILED after ${duration.toFixed(2)}ms\n`,
      err,
    );
    throw err;
  }
};

export const logMetric = (metric, data = {}) => {
  if (import.meta.env.DEV) {
    console.log(`📊 [Metric] ${metric}`, data);
  }
};

export default debugLog;
