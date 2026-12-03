/** The phases of a turn after the Move is chosen: the server says which one it is in. */
export const PHASE = { MOVE: 'move', BLOCK: 'block', ATTACK: 'attack', EVENT: 'event', TOWN: 'town', HIRE: 'hire', RECOVER: 'recover', DISCARD: 'discard' } as const

/** How the page keeps trying while the server is starting up or the connection drops. */
export const RETRY_ATTEMPTS = 30
export const RETRY_DELAY_MS = 1000

/** Waits between live-update reconnect attempts (the last one repeats), and the pause before starting over. */
export const RECONNECT_DELAYS_MS = [0, 1000, 3000, 5000, 10000]
export const RESTART_DELAY_MS = 2000
