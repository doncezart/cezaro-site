import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRateLimiter } from './rate-limit';

describe('createRateLimiter', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it('allows up to the burst capacity', () => {
		const rl = createRateLimiter({ capacity: 3, refillPerSecond: 1 });
		expect(rl.consume('k')).toBe(true);
		expect(rl.consume('k')).toBe(true);
		expect(rl.consume('k')).toBe(true);
		expect(rl.consume('k')).toBe(false);
	});

	it('refills tokens over time', () => {
		const rl = createRateLimiter({ capacity: 2, refillPerSecond: 1 });
		expect(rl.consume('k')).toBe(true);
		expect(rl.consume('k')).toBe(true);
		expect(rl.consume('k')).toBe(false);
		vi.advanceTimersByTime(1100);
		expect(rl.consume('k')).toBe(true);
	});

	it('isolates buckets per key', () => {
		const rl = createRateLimiter({ capacity: 1, refillPerSecond: 0.01 });
		expect(rl.consume('a')).toBe(true);
		expect(rl.consume('a')).toBe(false);
		expect(rl.consume('b')).toBe(true);
	});

	it('reset() clears a key immediately', () => {
		const rl = createRateLimiter({ capacity: 1, refillPerSecond: 0.01 });
		expect(rl.consume('k')).toBe(true);
		expect(rl.consume('k')).toBe(false);
		rl.reset('k');
		expect(rl.consume('k')).toBe(true);
	});
});
