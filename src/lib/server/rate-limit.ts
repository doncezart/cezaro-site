/**
 * In-memory leaky-bucket rate limiter.
 *
 * Process-local — fine for single-instance deployments. If you scale to multiple
 * Node instances, replace with a Redis/Postgres implementation behind the same
 * `consume()` signature.
 */

type Bucket = { tokens: number; lastRefill: number };

export type RateLimiterOptions = {
	/** Maximum tokens the bucket holds (== burst size). */
	capacity: number;
	/** Tokens added per second. */
	refillPerSecond: number;
	/** How long to keep idle buckets before garbage-collecting. */
	idleTtlMs?: number;
};

export type RateLimiter = {
	/** Returns true if a token was available (request allowed), false if throttled. */
	consume(key: string, cost?: number): boolean;
	/** Force-clear a key (e.g. after a successful login). */
	reset(key: string): void;
};

export function createRateLimiter(opts: RateLimiterOptions): RateLimiter {
	const { capacity, refillPerSecond, idleTtlMs = 10 * 60_000 } = opts;
	const buckets = new Map<string, Bucket>();

	function refill(b: Bucket, now: number): void {
		const elapsed = (now - b.lastRefill) / 1000;
		if (elapsed <= 0) return;
		b.tokens = Math.min(capacity, b.tokens + elapsed * refillPerSecond);
		b.lastRefill = now;
	}

	function gc(now: number): void {
		// O(n) sweep is fine — login traffic is sparse.
		for (const [k, b] of buckets) {
			if (now - b.lastRefill > idleTtlMs && b.tokens >= capacity) buckets.delete(k);
		}
	}

	let lastGc = Date.now();

	return {
		consume(key, cost = 1) {
			const now = Date.now();
			if (now - lastGc > 60_000) {
				lastGc = now;
				gc(now);
			}
			let b = buckets.get(key);
			if (!b) {
				b = { tokens: capacity, lastRefill: now };
				buckets.set(key, b);
			}
			refill(b, now);
			if (b.tokens < cost) return false;
			b.tokens -= cost;
			return true;
		},
		reset(key) {
			buckets.delete(key);
		},
	};
}

/**
 * Login limiter: 5 attempts / 15 minutes (~ 1 token every 180s after burst).
 * Shared across username AND ip dimensions — both must allow.
 */
export const loginLimiter = createRateLimiter({
	capacity: 5,
	refillPerSecond: 1 / 180,
});
