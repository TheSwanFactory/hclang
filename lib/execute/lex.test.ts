import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameArg,
  FrameArray,
  FrameBits,
  FrameCount,
  FrameDateTime,
  FrameDuration,
  FrameExpr,
  FrameGroup,
  FrameInt,
  FrameName,
  FrameNote,
  FrameOperator,
  FrameParam,
  FrameSchema,
  FrameScopeAnchor,
  FrameString,
  FrameSymbol,
  FrameURI,
} from "../frames.ts";
import { Lex } from "./lex.ts";
import { LexPipe } from "./lex-pipe.ts";
import { ParsePipe } from "./parse-pipe.ts";
import { sigilizer } from "../sigilizer.ts";
import { type AtomSyntax, ScanDisposition } from "../scan.ts";

const lexAtoms = (source: string): Frame[] => {
  const output = new FrameArray([]);
  const parser = new ParsePipe(output, FrameGroup);
  const lexer = new LexPipe(parser);

  new FrameString(source).scanInto(lexer);

  const group = output.at(0) as FrameGroup;
  const expr = group.asArray()[0] as FrameExpr;
  return expr.asArray();
};

const lexResult = (source: string): Frame => {
  const output = new FrameArray([]);
  const parser = new ParsePipe(output, FrameGroup);
  const lexer = new LexPipe(parser);

  return new FrameString(source).scanInto(lexer);
};

const lexChunkedAtoms = (chunks: string[]): Frame[] => {
  const output = new FrameArray([]);
  const parser = new ParsePipe(output, FrameGroup);
  const lexer = new LexPipe(parser);
  let receiver: Frame = lexer;

  chunks.forEach((chunk) => {
    receiver = new FrameString(chunk).scanInto(receiver, false);
  });
  new FrameString("").scanInto(receiver);

  const group = output.at(0) as FrameGroup;
  const expr = group.asArray()[0] as FrameExpr;
  return expr.asArray();
};

Deno.test("named errors complete at EOF and redispatch each source boundary", () => {
  for (
    const [prefix, name] of ["zero", "invalid-scale", "_private", "Reason_12"]
      .flatMap((name) => [["$!.", name], ["$!!.", name]])
  ) {
    const source = `${prefix}${name}`;
    // Source raises only user errors: `$!.reason` raises `$!!.reason`.
    const raised = `$!!.${name}`;
    const atoms = lexAtoms(source);
    expect(atoms.map(String)).toEqual([raised]);
    expect(atoms[0].isError()).toBe(true);
    for (let split = 1; split < source.length; split++) {
      expect(
        lexChunkedAtoms([source.slice(0, split), source.slice(split)]).map(
          String,
        ),
      )
        .toEqual([raised]);
    }
    expect(lexAtoms(source + " 2").map(String)).toEqual([raised, "2"]);
    expect(lexAtoms(source + "+2").map(String)).toEqual([raised, "+", "2"]);
    for (const [open, close] of [["{", "}"], ["[", "]"], ["(", ")"]]) {
      for (const semi of ["", ";"]) {
        const nested = `${open}${source}${semi}${close}`;
        for (let split = 1; split < nested.length; split++) {
          expect(
            lexChunkedAtoms([nested.slice(0, split), nested.slice(split)]).map(
              String,
            ),
          )
            .toEqual(lexAtoms(nested).map(String));
        }
        expect(lexResult(nested).is.lexical).not.toBe(true);
      }
    }
  }
  for (
    const source of [
      "$!.",
      "$!.;",
      "$!.1bad",
      "$!!.",
      "$!!.1bad",
      "$!!",
      "$!!x",
      // The removed legacy note forms (a13/14 §2).
      "$!missing;",
      "$>bounds;",
      "$<>type;",
    ]
  ) {
    expect(lexResult(source).is.lexical, source).toBe(true);
    expect(lexResult(source).toString()).toContain("$!.lex-dollar-form");
  }
});

describe("Lex", () => {
  it("recognizes membership runs and terminates type/schema accessors", () => {
    for (const op of ["~", "~~", "~~~"]) {
      expect(lexAtoms(`1${op}[1]`).map(String)).toEqual(["1", op, "[1]"]);
    }
    expect(lexAtoms("x.<>").map(String)).toEqual(["x", ".<>"]);
    expect(lexAtoms("x.<^>").map(String)).toEqual(["x", ".<^>"]);
    expect(lexAtoms("<1.<>>").map(String)).toEqual(["<1 .<>>"]);
  });

  it("lexes file and host anchors with longest-match dollar rules", () => {
    const file = lexAtoms("$");
    const host = lexAtoms("$$");
    const fileProperty = lexAtoms("$.value ");
    const hostProperty = lexAtoms("$$.value ");

    expect(file).toHaveLength(1);
    expect(file[0]).toBeInstanceOf(FrameScopeAnchor);
    expect(file[0].toString()).toEqual("$");
    expect(host).toHaveLength(1);
    expect(host[0]).toBeInstanceOf(FrameScopeAnchor);
    expect(host[0].toString()).toEqual("$$");
    expect(fileProperty.map(String)).toEqual(["$", ".value"]);
    expect(hostProperty.map(String)).toEqual(["$$", ".value"]);
  });

  // An anchor names an evaluation root only at a token boundary, so every
  // family whose lexeme ends in `\w` or `-` refuses an adjacent dollar rather
  // than splitting into a value and a bare anchor.
  for (
    const source of [
      "identity$",
      "identity$$",
      "name$",
      "name$$",
      "name-$$",
      "1$",
      "123$$",
      "0$",
      "0b101$",
      "0xff$$",
      "@ctl$",
      "@ctl$$",
      ".set$",
      ".set$$",
      "_$",
      "__$",
      "-$",
      "-$$",
      "--$",
      ".-$",
    ]
  ) {
    it(`rejects a dollar suffix on identifier ${source}`, () => {
      const result = lexResult(source);

      expect(result.is.lexical).toBe(true);
      expect(result.is.error).toBe(true);
      expect(result.toString()).toContain("$!.lex-dollar-form");
    });
  }

  // A sigil that is not itself an identifier continuation still ends a token,
  // so an anchor may follow it exactly as the highlighter's boundary allows.
  for (
    const source of [
      "@$ ",
      ".$ ",
      ".+$ ",
      ".^$ ",
      "_^$ ",
      "+$ ",
      "<=$ ",
      "1 $ ",
    ]
  ) {
    it(`admits a boundary-legal anchor in ${source.trim()}`, () => {
      expect(lexResult(source).is.error).toBeFalsy();
    });
  }

  it("separates an anchor from the sigil that precedes it", () => {
    expect(lexAtoms("@$ ").map(String)).toEqual(["@", "$"]);
    expect(lexAtoms(".+$ ").map(String)).toEqual([".+", "$"]);
    // A hyphen is the one operator character that also continues an
    // identifier, so it reserves where the other operators do not.
    expect(lexAtoms("+$ ").map(String)).toEqual(["+", "$"]);
  });

  it("lexes host anchors identically across every two-chunk split", () => {
    const source = "$$.value";

    for (let split = 1; split < source.length; split++) {
      expect(
        lexChunkedAtoms([source.slice(0, split), source.slice(split)]).map(
          String,
        ),
      ).toEqual(["$$", ".value"]);
    }
  });

  for (
    const source of [
      "$+pass;",
      "$-fail;",
      "$~todo;",
      "$=summary;",
    ]
  ) {
    it(`retains testdoc note ${source} behind the dollar family`, () => {
      const atoms = lexAtoms(`${source} `);

      expect(atoms).toHaveLength(1);
      expect(atoms[0]).toBeInstanceOf(FrameNote);
      expect(atoms[0].toString()).toContain(source.slice(0, -1));
    });
  }

  it("preserves name and operator boundaries", () => {
    expect(lexAtoms(".a-b ").map(String)).toEqual([".a-b"]);
    expect(lexAtoms(".a+b ").map(String)).toEqual([".a", "+", "b"]);
    expect(lexAtoms(".+ ").map(String)).toEqual([".+"]);
    expect(lexAtoms(".plain, ").map(String)).toEqual([".plain"]);
  });

  it("ends an operator at a comparison bracket, which opens a schema", () => {
    // The two abut, so they lex as one tight expression.
    const atoms = lexAtoms("1 +<2> ");
    expect(atoms.map(String)).toEqual(["1", "(+ <2>)"]);
    const [operator, schema] = (atoms[1] as FrameExpr).asArray();
    expect(operator).toBeInstanceOf(FrameOperator);
    expect(operator.toString()).toEqual("+");
    expect(schema).toBeInstanceOf(FrameSchema);
  });

  describe("effect-boundary arrow `->` (006.17)", () => {
    it("lexes `->` as one operator between its operands", () => {
      const atoms = lexAtoms("a -> b ");
      expect(atoms.map(String)).toEqual(["a", "->", "b"]);
      expect(atoms[1]).toBeInstanceOf(FrameOperator);
    });

    it("lexes `->` as one operator identically across every split", () => {
      // The `>` must not redispatch to schema syntax after the opening `-`.
      expect(lexChunkedAtoms(["a -", "> b "]).map(String)).toEqual(
        ["a", "->", "b"],
      );
      expect(lexChunkedAtoms(["a ", "-", ">", " b "]).map(String)).toEqual(
        ["a", "->", "b"],
      );
    });

    it("keeps a lone `-` as subtraction when no `>` follows it", () => {
      // Only a hyphen immediately followed by `>` fuses; a spaced hyphen is
      // ordinary subtraction, so the arrow does not disturb `-`.
      expect(lexAtoms("a - b ").map(String)).toEqual(["a", "-", "b"]);
      expect(lexAtoms("a-b ").map(String)).toEqual(["a-b"]);
    });
  });

  for (const name of [".<", ".>", ".<=", ".>="]) {
    it(`lexes ${name} as one selected dotted name`, () => {
      const atoms = lexAtoms(`${name} `);

      expect(atoms).toHaveLength(1);
      expect(atoms[0]).toBeInstanceOf(FrameName);
      expect(atoms[0].toString()).toEqual(name);
    });

    it(`lexes ${name} identically across every two-chunk split`, () => {
      for (let split = 1; split < name.length; split++) {
        expect(
          lexChunkedAtoms([name.slice(0, split), name.slice(split)]).map(
            String,
          ),
        ).toEqual([name]);
      }
    });
  }

  describe("size operators (#411, 010.04)", () => {
    for (const name of [".#", ".##", ".###"]) {
      it(`lexes ${name} as one dotted name across every two-chunk split`, () => {
        const atoms = lexAtoms(`${name} `);

        expect(atoms).toHaveLength(1);
        expect(atoms[0]).toBeInstanceOf(FrameName);
        expect(atoms[0].toString()).toEqual(name);
        for (let split = 1; split < name.length; split++) {
          expect(
            lexChunkedAtoms([name.slice(0, split), name.slice(split)]).map(
              String,
            ),
          ).toEqual([name]);
        }
      });
    }

    it("ends a size operator where the next term begins", () => {
      expect(lexAtoms("x.## ").map(String)).toEqual(["x", ".##"]);
      // A digit literal ends at its dot, so a count literal reaches `.#`.
      expect(lexAtoms("5.# ").map(String)).toEqual(["5", ".#"]);
      expect(lexAtoms("x.#a ").map(String)).toEqual(["x", ".#", "a"]);
      expect(lexAtoms("x.##.# ").map(String)).toEqual(["x", ".##", ".#"]);
      expect(lexAtoms("x.###.## ").map(String)).toEqual(["x", ".###", ".##"]);
    });

    it("leaves every other `#` beginning a comment", () => {
      expect(lexAtoms("x #c# ").map(String)).toEqual(["x"]);
      expect(lexAtoms("x #.## ").map(String)).toEqual(["x"]);
      // No name contains `#`, so `.foo#bar` is a name before a comment.
      expect(lexAtoms(".foo#bar# ").map(String)).toEqual([".foo"]);
      expect(lexAtoms("..# ").map(String)).toEqual([".."]);
      // After the dot `#` is an operator character, so a run of them, a
      // fifth hash included, is one name and is never split.
      expect(lexAtoms("x.##### #c# ").map(String)).toEqual(["x", ".#####"]);
      expect(lexAtoms("x.#+1 ").map(String)).toEqual(["x", ".#+", "1"]);
      expect(lexAtoms("x.# + 1 ").map(String)).toEqual(["x", ".#", "+", "1"]);
      for (const source of ["x.##### ", "x.###### "]) {
        const name = source.trim().slice(1);
        for (let split = 1; split < source.length; split++) {
          expect(
            lexChunkedAtoms([source.slice(0, split), source.slice(split)])
              .map(String),
          ).toEqual(["x", name]);
        }
      }
    });
  });

  describe("`.#%` lexes as one name", () => {
    it("ends `.#%` where the next term begins and leaves `.#` and `%%` alone", () => {
      expect(lexAtoms("x.#% ").map(String)).toEqual(["x", ".#%"]);
      expect(lexAtoms("x.#%.# ").map(String)).toEqual(["x", ".#%", ".#"]);
      expect(lexAtoms("x.# %% 2 ").map(String)).toEqual(["x", ".#", "%%", "2"]);
      expect(lexAtoms("x.#% #c# ").map(String)).toEqual(["x", ".#%"]);
    });

    it("reads `.#%%` as one name rather than splitting it", () => {
      expect(lexAtoms("x.#%%2 ").map(String)).toEqual(["x", ".#%%", "2"]);
    });
  });

  describe("operator runs `.##%` … `.###%%%`", () => {
    // After the dot `#` and `%` are operator characters, so each run is one name.
    const observers = [
      ".##%",
      ".###%",
      ".##%%",
      ".###%%",
      ".##%%%",
      ".###%%%",
    ];

    it("reads each spelling as one token, whole and in chunks", () => {
      for (const observer of observers) {
        expect(lexAtoms(`x${observer} `).map(String)).toEqual(["x", observer]);
        expect(lexAtoms(`x${observer}.# `).map(String))
          .toEqual(["x", observer, ".#"]);
        expect(lexAtoms(`x${observer} #c# `).map(String))
          .toEqual(["x", observer]);
        expect(lexAtoms(`x${observer}2 `).map(String))
          .toEqual(["x", observer, "2"]);
        const source = `x${observer} `;
        for (let split = 1; split < source.length; split++) {
          expect(
            lexChunkedAtoms([source.slice(0, split), source.slice(split)])
              .map(String),
          ).toEqual(["x", observer]);
        }
      }
    });

    it("leaves the size operators, `%%` and comments apart", () => {
      expect(lexAtoms("x.## %% 2 ").map(String))
        .toEqual(["x", ".##", "%%", "2"]);
      expect(lexAtoms("x.### %% 2 ").map(String))
        .toEqual(["x", ".###", "%%", "2"]);
      expect(lexAtoms("x.#% ").map(String)).toEqual(["x", ".#%"]);
      expect(lexAtoms("x.#### ").map(String)).toEqual(["x", ".####"]);
      expect(lexAtoms("x.##.#% ").map(String)).toEqual(["x", ".##", ".#%"]);
    });

    it("reads any longer `%` run as one name, never splitting it", () => {
      for (const name of [".##%%%%", ".###%%%%", ".#%%%", ".####%"]) {
        expect(lexAtoms(`x${name}2 `).map(String)).toEqual(["x", name, "2"]);
      }
    });
  });

  it("lexes a trailing-underscore mutating name across chunk boundaries", () => {
    for (const name of [".mutator_", "mutator_", "@mutator_"]) {
      expect(lexAtoms(`${name} `).map(String)).toEqual([name]);
      for (let split = 1; split < name.length; split++) {
        expect(
          lexChunkedAtoms([name.slice(0, split), name.slice(split)]).map(
            String,
          ),
        ).toEqual([name]);
      }
    }
  });

  it("ends an identifier at a colon, which is only an operator", () => {
    expect(lexAtoms(".mutator:x ").map(String)).toEqual([".mutator", ":", "x"]);
    expect(lexAtoms("mutator:x ").map(String)).toEqual(["mutator", ":", "x"]);
    expect(lexAtoms("@mutator:x ").map(String)).toEqual(["@mutator", ":", "x"]);
  });
  it("ends an identifier before a colon run, which lexes as one symbol", () => {
    // The old mutating-colon rule had to decide how many colons joined a name.
    // Now the name simply stops, and a run of operator characters is one symbol
    // that no operator table binds.
    expect(lexAtoms(".mutator:: ").map(String)).toEqual([".mutator", "::"]);
    expect(lexAtoms("mutator:: ").map(String)).toEqual(["mutator", "::"]);
    expect(lexAtoms(":: ").map(String)).toEqual(["::"]);
  });

  it("keeps a standalone colon as an operator", () => {
    expect(lexAtoms(": ").map(String)).toEqual([":"]);
  });

  it("lexes source parent lookup and declaration names", () => {
    for (const name of ["_", "__", "___"]) {
      const local = lexAtoms(`${name} `);
      expect(local).toHaveLength(1);
      expect(local[0]).toBeInstanceOf(FrameArg);
      expect(local[0].toString()).toEqual(name);
    }

    const parent = lexAtoms("_^ ");
    expect(parent).toHaveLength(1);
    expect(parent[0]).toBeInstanceOf(FrameParam);
    expect(parent[0].toString()).toEqual("_^");

    const outerParent = lexAtoms("_^^ ");
    expect(outerParent).toHaveLength(1);
    expect(outerParent[0]).toBeInstanceOf(FrameParam);
    expect(outerParent[0].toString()).toEqual("_^^");

    // The parent declaration needs no lexer rule of its own: `^` is already an
    // operator character, so `.^` lexes as an ordinary name and completes on
    // the following character.
    const declaration = lexAtoms(".^ ");
    expect(declaration).toHaveLength(1);
    expect(declaration[0]).toBeInstanceOf(FrameName);
    expect(declaration[0].toString()).toEqual(".^");
  });

  it("lexes a run of dots as one name", () => {
    for (const name of [".", "..", "..."]) {
      const atoms = lexAtoms(`${name} `);
      expect(atoms).toHaveLength(1);
      expect(atoms[0]).toBeInstanceOf(FrameName);
      expect(atoms[0].toString()).toEqual(name);

      for (let split = 1; split < name.length; split++) {
        expect(
          lexChunkedAtoms([name.slice(0, split), name.slice(split)]).map(
            String,
          ),
        ).toEqual([name]);
      }
    }
  });

  it("preserves parent identifiers across chunk boundaries", () => {
    for (const name of ["_^", "_^^"]) {
      for (let split = 1; split < name.length; split++) {
        expect(
          lexChunkedAtoms([name.slice(0, split), name.slice(split)]).map(
            String,
          ),
        ).toEqual([name]);
      }
    }
  });

  it("nests curly quotes without an escape character", () => {
    expect(lexAtoms("“a “b” c” ").map(String)).toEqual(["“a “b” c”"]);
    expect(lexAtoms("“a”“b” ").map(String)).toEqual(["“a”", "“b”"]);
  });

  it("lexes an ASCII-quoted run as one canonical string", () => {
    expect(lexAtoms('"a" ').map(String)).toEqual(["“a”"]);
    expect(lexAtoms('"" ').map(String)).toEqual(["“”"]);
    expect(lexAtoms('"""a"b""" ').map(String)).toEqual(['“a"b”']);
    expect(lexAtoms('"a“b”c" ').map(String)).toEqual(["“a“b”c”"]);
    expect(lexAtoms('“a "b" c” ').map(String)).toEqual(['“a "b" c”']);
  });

  it("lexes ASCII-quoted strings identically across every two-chunk split", () => {
    const source = '"""a"b"""';

    for (let split = 1; split < source.length; split++) {
      expect(
        lexChunkedAtoms([source.slice(0, split), source.slice(split)]).map(
          String,
        ),
      ).toEqual(['“a"b”']);
    }
  });

  it("lexes a resource identifier and its components", () => {
    const atoms = lexAtoms("'jsr:@swanfactory/hclang' ");

    expect(atoms).toHaveLength(1);
    expect(atoms[0]).toBeInstanceOf(FrameURI);
    expect(atoms[0].toString()).toEqual("'jsr:@swanfactory/hclang'");
    expect(atoms[0].get("scheme").toString()).toEqual("“jsr”");
  });

  it("lexes a time literal as one atom of its own family", () => {
    const atoms = lexAtoms("%2026-08-21T00:00:00Z% ");

    expect(atoms).toHaveLength(1);
    expect(atoms[0]).toBeInstanceOf(FrameDateTime);
    expect(atoms[0].toString()).toEqual("%2026-08-21T00:00:00Z%");
    expect(lexAtoms("%PT1H% ")[0]).toBeInstanceOf(FrameDuration);
  });

  it("hands the doubled delimiter back to the operator that owns it", () => {
    // The `%…%` versus `%%` ruling: there is no empty time literal, because
    // `%%` is Modulo and a literal with no body would name nothing.
    const atoms = lexAtoms("%% ");

    expect(atoms).toHaveLength(1);
    expect(atoms[0]).toBeInstanceOf(FrameOperator);
    expect(atoms[0].toString()).toEqual("%%");
  });

  it("leaves both modulo spellings reaching the operator", () => {
    // Bare since v0.27.0: a bind emits its term, not a wrapper (spec a16).
    expect(lexAtoms("9 %% 4 ").map(String)).toEqual(["9", "%%", "4"]);
    expect(lexAtoms("3.%%2 ").map(String)).toEqual(["3", ".%%", "2"]);
  });

  it("opens a time literal abutting an operator, not only after a space", () => {
    // `%` is an operator continuation character, so an operator would otherwise
    // swallow the sigil beside it and leave the rest of the line unterminated.
    // Nothing else in the language cares whether you write `1+1` or `1 + 1`.
    expect(lexAtoms("2*%PT1H% ").map(String)).toEqual(["2", "*", "%PT1H%"]);
    expect(lexAtoms("-%PT1H% ").map(String)).toEqual(["-", "%PT1H%"]);
    expect(lexAtoms("%PT1H%-%PT30M% ").map(String)).toEqual([
      "%PT1H%",
      "-",
      "%PT30M%",
    ]);
    for (const source of ["2*%PT1H% ", "%PT1H%-%PT30M% ", "-%PT1H% "]) {
      expect(lexResult(source).is.error).not.toBe(true);
    }
  });

  it("lexes a time literal identically across every two-chunk split", () => {
    const source = "%2026-08-21T00:00:00Z%";

    for (let split = 1; split < source.length; split++) {
      expect(
        lexChunkedAtoms([source.slice(0, split), source.slice(split)]).map(
          String,
        ),
      ).toEqual(["%2026-08-21T00:00:00Z%"]);
    }
  });

  it("reports an unterminated time literal rather than consuming the line", () => {
    for (const source of ["%2026-08-21", "%2026 08 21%"]) {
      const result = lexResult(source);

      expect(result.is.lexical).toBe(true);
      expect(result.is.error).toBe(true);
      expect(result.toString()).toContain("$!.lex-unterminated");
    }
  });

  it("keeps raw angle brackets structural", () => {
    const atoms = lexAtoms("<> ");

    expect(atoms).toHaveLength(1);
    expect(atoms[0]).toBe(Frame.all);
  });

  it("routes zero-led decimal source to numbers", () => {
    for (const source of ["0", "00", "01", "0123"]) {
      const atoms = lexAtoms(`${source} `);

      expect(atoms).toHaveLength(1);
      expect(atoms[0]).toBeInstanceOf(FrameCount);
      // An integer prints its value (spec a32/01, 6.2).
      expect(atoms[0].toString()).toEqual(String(Number(source)));
    }
  });

  it("keeps explicitly prefixed zero source as blobs", () => {
    for (const source of ["0b101", "0c13", "0o17", "0xff", "0v8v"]) {
      const atoms = lexAtoms(`${source} `);

      expect(atoms).toHaveLength(1);
      expect(atoms[0]).toBeInstanceOf(FrameBits);
      expect(atoms[0].toString()).toEqual(source);
    }
  });

  it("reserves a letter after a lone leading zero only (#705)", () => {
    for (const source of ["5q1", "05q1", "00q1", "10q1", "0 q1"]) {
      expect(lexAtoms(`${source} `).at(-1)?.toString()).toEqual("q1");
    }
    expect(lexAtoms("0_ ")).toHaveLength(2);
  });

  it("routes zero source identically across chunk boundaries", () => {
    for (
      const [source, printed] of [
        ["0123", "123"],
        ["0b101", "0b101"],
        ["0c13", "0c13"],
        ["0v8v", "0v8v"],
      ]
    ) {
      for (let split = 1; split < source.length; split++) {
        expect(
          lexChunkedAtoms([source.slice(0, split), source.slice(split)]).map(
            String,
          ),
        ).toEqual([printed]);
      }
    }
  });

  it("groups a phone-shaped number after its sign (a30/07d)", () => {
    const atoms = lexAtoms("+1.408.555.1212 ");
    expect(atoms.map(String)).toEqual(["+", "(1 .408 .555 .1212)"]);
    expect((atoms[1] as FrameExpr).asArray().map(String)).toEqual([
      "1",
      ".408",
      ".555",
      ".1212",
    ]);
  });

  it("lexes Cart and Zip palindromes as single operators across chunks", () => {
    for (const operator of ["&|&", "|&|", "&&&", "|||"]) {
      const expected = ["xs", operator, "ys"];
      const source = `xs ${operator} ys `;
      const atoms = lexAtoms(source);
      expect(atoms.map(String)).toEqual(expected);
      expect(atoms[1]).toBeInstanceOf(FrameOperator);
      for (let split = 1; split < source.length; split++) {
        expect(
          lexChunkedAtoms([source.slice(0, split), source.slice(split)]).map(
            String,
          ),
        ).toEqual(expected);
      }
    }
  });

  it("accepts arbitrary non-structural operator runs", () => {
    expect(lexAtoms("+? ").map(String)).toEqual(["+?"]);
  });

  it("ends lower-base blobs before an invalid digit", () => {
    expect(lexAtoms("0b102 ").map(String)).toEqual(["0b10", "2"]);
  });

  it("emits a byte payload before scanning the following symbol", () => {
    expect(lexAtoms("\\1\\a7 ").map(String)).toEqual(["\\1\\a", "7"]);
  });

  it("supplies live scope while preserving dynamic byte boundaries", () => {
    const output = new FrameArray([]);
    output.set("size", new FrameInt("1"));
    const parser = new ParsePipe(output, FrameGroup);
    const lexer = new LexPipe(parser);

    new FrameString("\\size\\a7 ").scanInto(lexer);

    const group = output.at(0) as FrameGroup;
    const expr = group.asArray()[0] as FrameExpr;
    expect(expr.asArray().map(String)).toEqual(["\\1\\a", "7"]);
  });

  it("resets recognition between values sharing one lexer", () => {
    // The `\` lexer transitions to a payload receiver, completes, and must be
    // ready to recognize the next length with no placeholder value in between.
    expect(lexAtoms("\\1\\a\\2\\bc ").map(String)).toEqual([
      "\\1\\a",
      "\\2\\bc",
    ]);
    expect(lexAtoms("“a”“b” ").map(String)).toEqual(["“a”", "“b”"]);
  });

  it("recognizes both import arrows across every two-chunk split", () => {
    for (
      const source of [
        ". <- './a.hc'",
        "module <- './a.hc'",
        "module<-'./a.hc'",
        "module<- './a.hc'",
        "module <-'./a.hc'",
      ]
    ) {
      for (let split = 1; split < source.length; split++) {
        const output = new FrameArray([]);
        const parser = new ParsePipe(output, FrameGroup, {
          importSource: () => Frame.nil,
        });
        const lexer = new LexPipe(parser);
        let receiver: Frame = lexer;
        for (const chunk of [source.slice(0, split), source.slice(split)]) {
          receiver = new FrameString(chunk).scanInto(receiver, false);
        }
        new FrameString("").scanInto(receiver);

        const group = output.at(0) as FrameGroup;
        const expr = group.asArray()[0] as FrameExpr;
        expect(expr.asArray()[0].className()).toEqual("FrameImport");
      }
    }
  });

  it("keeps negative decimal values inside schema syntax", () => {
    for (const source of ["<-1>", "<-0>", "<-01>"]) {
      const atoms = lexAtoms(`${source} `);

      // As written, since v0.28.0: a source aggregate prints bare (spec a16).
      // The sign stands apart from the bracket, since `<- 1>` would read back
      // as the import arrow.
      // It is source and not yet a value, so the integer it holds prints as
      // written too: `01` stays `01` (a32/07, 4).
      const expected = `< - ${source.slice(2, -1)}>`;
      expect(atoms).toHaveLength(1);
      expect(atoms[0]).toBeInstanceOf(FrameSchema);
      expect(atoms[0].toString()).toEqual(expected);

      for (let split = 1; split < source.length; split++) {
        const chunked = lexChunkedAtoms([
          source.slice(0, split),
          source.slice(split),
        ]);
        expect(chunked).toHaveLength(1);
        expect(chunked[0]).toBeInstanceOf(FrameSchema);
        expect(chunked[0].toString()).toEqual(expected);
      }
    }
  });

  it("keeps populated and nested schema syntax beside the arrow", () => {
    expect(lexAtoms("<.x 1> ").map(String)).toEqual(["<.x 1>"]);
    expect(lexAtoms("<<>> ").map(String)).toEqual(["<<>>"]);
    expect(lexResult("<").is.error).toBeFalsy();
    expect(lexAtoms(".< ").map(String)).toEqual([".<"]);
    expect(lexAtoms(".<= ").map(String)).toEqual([".<="]);
  });

  it("reports an unterminated byte length at physical end of input", () => {
    const output = new FrameArray([]);
    const parser = new ParsePipe(output, FrameGroup);
    const pending = new FrameString("\\12").scanInto(
      new LexPipe(parser),
      false,
    );
    const result = sigilizer.finish(pending, FrameSymbol.end());

    expect(result.is.error).toEqual(true);
    expect(result.toString()).toEqual("$!.lex-unterminated \\12");
  });

  it("reports a factoryless completion that omits its value", () => {
    const malformed: AtomSyntax = {
      NAME: "Malformed",
      SIGIL_STARTS: [{ key: "x", mode: "atom" }],
      recognize: () => ({ disposition: ScanDisposition.CompleteConsume }),
      finish: () => ({ disposition: ScanDisposition.CompleteConsume }),
    };

    const result = new Lex(malformed).completeScan();

    expect(result.is.error).toEqual(true);
    expect(result.is.lexical).toEqual(true);
    expect(result.toString()).toEqual(
      "Malformed completed without a value or source factory",
    );
  });
  it("refuses a transition to a receiver that is not an atom (#524)", () => {
    const lex = new Lex(FrameString.SYNTAX);
    expect(lex.transitionScan(new FrameArray([]))).toEqual({
      disposition: ScanDisposition.Error,
      message: "$!.lex-internal transition-atom",
    });
  });

  it("redispatches the first payload character after a dynamic zero length", () => {
    const output = new FrameArray([]);
    output.set("size", new FrameInt("0"));
    const parser = new ParsePipe(output, FrameGroup);
    const lexer = new LexPipe(parser);

    new FrameString("\\size\\7 ").scanInto(lexer);

    const group = output.at(0) as FrameGroup;
    const expr = group.asArray()[0] as FrameExpr;
    expect(expr.asArray().map(String)).toEqual(["\\0\\", "7"]);
  });
});
