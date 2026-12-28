import type { Frame } from "../frames/frame.ts";
import { FrameLazy } from "../frames/frame-lazy.ts";

/**
 * `{claim} ?~ (.s S, .t T)`: whether the claim always holds of names with those
 * schemas (spec a31/18). `<>` is always and `()` is never. `$!.sometimes` is
 * neither, with an example of each, and `$!.unsettled` is not known (a31/19).
 */
export const Judge = (claim: Frame, names: Frame): Frame =>
  FrameLazy.ask(claim, names);
