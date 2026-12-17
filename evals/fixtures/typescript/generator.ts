function outer() {
  function* nested() { if (legacy) yield 1; }
  function ordinary() { if (legacy) return; }
  return { nested, ordinary };
}
