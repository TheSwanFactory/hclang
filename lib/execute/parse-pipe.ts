import { Frame, FrameExpr } from "../frames.ts";
import { comment } from "../frames/frame-comment.ts";
import { atoms, groups } from "./syntax.ts";

/** Families own their spelling. The parser owns nesting and separation. */
export function parse(source: string): FrameExpr[] {
  let rest = source;
  const group = (close = ""): FrameExpr[] => {
    const expressions: FrameExpr[] = [];
    let terms: Frame[] = [];
    let tight: Frame[] = [];
    const space = () => {
      if (tight.length) {
        terms.push(tight.length === 1 ? tight[0] : new FrameExpr(tight));
        tight = [];
      }
    };
    const finish = (statement = false) => {
      space();
      if (!terms.length) return;
      const expression = new FrameExpr(terms);
      expression.statement = statement;
      expressions.push(expression);
      terms = [];
    };
    while (rest.length) {
      const ch = rest[0];
      const ignored = comment.exec(rest);
      if (ignored) {
        rest = rest.slice(ignored[0].length);
        continue;
      }
      if (/\s|[,;]/.test(ch)) {
        rest = rest.slice(1);
        if (ch === ";" || ch === "," || ch === "\n") finish(ch === ";");
        else space();
        continue;
      }
      if (groups.some((family) => family.delimiters[1] === ch)) {
        if (!close) throw new Error("$!.parse-unmatched-structure");
        if (ch !== close) throw new Error("$!.parse-mismatched-structure");
        rest = rest.slice(1);
        finish();
        return expressions;
      }
      const family = groups.find((type) => type.delimiters[0] === ch);
      if (family) {
        rest = rest.slice(1);
        tight.push(new family(group(family.delimiters[1])));
        continue;
      }
      if (rest.startsWith("<>")) {
        tight.push(Frame.all);
        rest = rest.slice(2);
        continue;
      }
      const type = atoms.find((candidate) => candidate.syntax.test(rest));
      if (!type) throw new Error("$!.unknown-symbol " + ch);
      const spelling = type.syntax.exec(rest)![0];
      tight.push(new type(spelling));
      rest = rest.slice(spelling.length);
    }
    if (close) throw new Error("$!.parse-unclosed-structure");
    finish();
    return expressions;
  };
  return group();
}
