export function fixed(mode: string) {
  const start = mode === 'pro' ? 2 : 1;
  const finish = mode === 'pro' ? 8 : 4;
  return start + finish;
}

export function mutable(state: { mode: string }) {
  const start = state.mode === 'pro' ? 2 : 1;
  state.mode = 'pro';
  return start + (state.mode === 'pro' ? 8 : 4);
}

export function unknown(state: { mode: string }, update: () => void) {
  const start = state.mode === 'pro' ? 2 : 1;
  update();
  return start + (state.mode === 'pro' ? 8 : 4);
}

export function first(mode: string) {
  const state = { mode };
  return unknown(state, () => mode.toUpperCase());
}

export function second(mode: string) {
  const state = { mode };
  const alias = state;
  return unknown(state, () => { alias.mode = 'pro'; });
}
