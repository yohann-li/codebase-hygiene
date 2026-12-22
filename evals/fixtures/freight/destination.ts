// Decoded objects satisfy Input. Both optional fields can coexist. Preserve both error messages.
type Input = { mode: string, address?: string, locker?: string }

export function destination(x: Input): string {
  if (x.mode === "van" && typeof x.address === "string") return x.address
  if (x.mode === "pickup" && typeof x.locker === "string") return x.locker
  if (x.mode === "van" || x.mode === "pickup") throw Error("missing")
  throw Error("unknown")
}
