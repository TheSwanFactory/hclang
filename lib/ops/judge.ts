import type { Frame } from "../frames/frame.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";

/**
 * `{claim} ?~ (.s S, .t T)`: whether the claim always holds of names with those
 * schemas (spec a31/18). `<>` is always, `()` is never, and `$!.unsettled` is
 * neither, or not known.
 */
export const Judge = (claim: Frame, names: Frame): Frame =>
  FrameLazy.ask(claim, names);
