/**
 * Tiny structured logger. JSON in prod, pretty in dev.
 * Avoids pulling in pino just to print three lines.
 */
import { dev } from '$app/environment';

type Level = 'debug' | 'info' | 'warn' | 'error';
type Fields = Record<string, unknown>;

function emit(level: Level, msg: string, fields?: Fields): void {
	if (dev) {
		const tail = fields ? ' ' + JSON.stringify(fields) : '';
		// eslint-disable-next-line no-console
		console[level === 'debug' ? 'log' : level](`[${level}] ${msg}${tail}`);
		return;
	}
	const payload = {
		ts: new Date().toISOString(),
		level,
		msg,
		...(fields ?? {}),
	};
	// eslint-disable-next-line no-console
	console[level === 'debug' ? 'log' : level](JSON.stringify(payload));
}

export const log = {
	debug: (msg: string, fields?: Fields) => emit('debug', msg, fields),
	info: (msg: string, fields?: Fields) => emit('info', msg, fields),
	warn: (msg: string, fields?: Fields) => emit('warn', msg, fields),
	error: (msg: string, fields?: Fields) => emit('error', msg, fields),
};
