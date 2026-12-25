import { Frame } from "./frame.ts";

/**
 * How an error names what it is about (spec a32/01, 1.1).
 *
 * An error carries each operand as the operand prints, so its text says the
 * same thing in every host: a class of the host has one name in the library
 * and another in a minified build, and two equal numbers may be held by two
 * classes. HC has no names for kinds to print instead.
 *
 * An operand can be very large, and an error that printed a million elements
 * would hide its own reason. So one that prints longer than `SUBJECT_LIMIT`
 * prints its beginning, its end and its Count, as `([7, 7, … 7, 7] .# 300)`.
 * The beginning and the end show what it is, and the Count how much of it
 * there is. The limit is on the printed text, never on the kind of value. A
 * Count that is itself too long to read is left out: a number's Count is the
 * number, and would print the operand a second time.
 *
 * @module
 */

/** The longest an operand prints whole in an error, in characters. */
export const SUBJECT_LIMIT = 80;

/** How much of the beginning of a longer operand prints. */
const HEAD = 56;

/** How much of its end prints, which keeps its closing delimiter. */
const TAIL = 8;

const isHighSurrogate = (unit: number): boolean =>
  unit >= 0xd800 && unit <= 0xdbff;

const isLowSurrogate = (unit: number): boolean =>
  unit >= 0xdc00 && unit <= 0xdfff;

/** The first `HEAD` characters, never ending on half of a character. */
const beginning = (text: string): string => {
  const cut = isHighSurrogate(text.charCodeAt(HEAD - 1)) ? HEAD - 1 : HEAD;
  return text.slice(0, cut);
};

/** The last `TAIL` characters, never starting on half of a character. */
const ending = (text: string): string => {
  const start = text.length - TAIL;
  return text.slice(isLowSurrogate(text.charCodeAt(start)) ? start + 1 : start);
};

/**
 * The Count of an operand as HC answers `.#`, or nothing for an operand that
 * has none, or whose Count is itself too long to read.
 */
const countOf = (operand: Frame): string => {
  const count = operand.referent().sizeFor(Frame.kCOUNT);
  if (count.is.error || count.is.void) return "";
  const text = count.toString();
  return text.length > SUBJECT_LIMIT ? "" : ` .# ${text}`;
};

/** A text too long to read, as its beginning, its end and what follows them. */
const shortened = (text: string, rest = ""): string =>
  `(${beginning(text)}…${ending(text)}${rest})`;

/** The text an error carries for `operand`. */
export const subjectOf = (operand: Frame): string => {
  const text = operand.toString();
  if (text.length <= SUBJECT_LIMIT) return text;
  return shortened(text, countOf(operand));
};

/**
 * The text an error carries for a count it was asked for, given as its value
 * or as it was written. It is shortened as an operand is, so
 * `(10 .** 400) “a”` names its count in under a line.
 */
export const countSubject = (count: bigint | string): string => {
  const text = count.toString();
  return text.length <= SUBJECT_LIMIT ? text : shortened(text);
};
