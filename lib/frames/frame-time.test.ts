import { expect } from "@std/expect";
import { describe, it } from "@std/testing/bdd";

import {
  Frame,
  FrameDateTime,
  FrameDuration,
  FrameInt,
  FrameTime,
  parseTimeLiteral,
} from "../frames.ts";
import { evaluate } from "../execute/evaluate.ts";

/** One time value from its literal body. */
const time = (body: string): Frame => parseTimeLiteral(body);

/** The rendering of one source unit's single result. */
const rendered = (source: string): string =>
  evaluate(source).toStringArray()[0];

describe("FrameTime", () => {
  it("is exported, and both kinds are peers of it", () => {
    expect(FrameDateTime.at("2026-08-21T00:00:00Z") instanceof FrameTime)
      .toBe(true);
    expect(FrameDuration.of("PT1H") instanceof FrameTime).toBe(true);
    expect(FrameDateTime.at("2026-08-21").dimension).toEqual("point");
    expect(FrameDuration.of("PT1H").dimension).toEqual("interval");
  });

  it("joins no promotion matrix, so it is inert to the numeric ladder", () => {
    expect(FrameDuration.of("PT1H").rank).toEqual(null);
    expect(FrameDateTime.at("2026-08-21").rank).toEqual(null);
  });

  describe("an instant", () => {
    it("renders canonically in UTC, so output re-reads as the same value", () => {
      expect(time("2026-08-21T08:30:00+0530").toString()).toEqual(
        "%2026-08-21T03:00:00Z%",
      );
    });

    it("keeps a fraction of a second, trimmed rather than padded", () => {
      expect(time("1970-01-01T00:00:00.000000001Z").toString()).toEqual(
        "%1970-01-01T00:00:00.000000001Z%",
      );
    });

    it("refuses a civil time with no offset, because that needs tzdata", () => {
      expect(time("2026-08-21T08:30:00").toString()).toEqual(
        "$!.time-offset-required %2026-08-21T08:30:00%",
      );
    });

    it("refuses an offset that carries a year past the range", () => {
      expect(time("999999-12-31T23:59:59Z").toString()).toEqual(
        "%+999999-12-31T23:59:59Z%",
      );
      expect(time("999999-12-31T23:59:59-23:59").toString()).toEqual(
        "$!.time-range %999999-12-31T23:59:59-23:59%",
      );
      expect(time("-999999-01-01T00:00:00+23:59").toString()).toEqual(
        "$!.time-range %-999999-01-01T00:00:00+23:59%",
      );
    });

    it("refuses a date the calendar does not have", () => {
      expect(time("2026-02-29").toString()).toEqual(
        "$!.time-malformed %2026-02-29%",
      );
      expect(time("2024-02-29").toString()).toEqual(
        "%2024-02-29T00:00:00Z%",
      );
      expect(time("2026-13-01").toString()).toEqual(
        "$!.time-malformed %2026-13-01%",
      );
      expect(time("2026-08-21T24:00:00Z").toString()).toEqual(
        "$!.time-malformed %2026-08-21T24:00:00Z%",
      );
    });

    it("survives the epoch and dates before it", () => {
      expect(time("1969-07-20T20:17:40Z").toString()).toEqual(
        "%1969-07-20T20:17:40Z%",
      );
      expect(time("1600-02-29").toString()).toEqual("%1600-02-29T00:00:00Z%");
    });

    it("compares by instant, so one moment spelled twice is one value", () => {
      const zulu = FrameDateTime.at("2026-08-21T15:30:00Z");
      const offset = FrameDateTime.at("2026-08-21T08:30:00-07:00");

      expect(zulu.equals(offset)).toBe(Frame.all);
      expect(zulu.equals(FrameDateTime.at("2026-08-22"))).toBe(Frame.nil);
      expect(zulu.equals(FrameDuration.of("PT1H"))).toBe(Frame.nil);
    });
  });

  describe("a duration", () => {
    it("renders canonically, with weeks folded into days", () => {
      expect(time("PT1H").toString()).toEqual("%PT1H%");
      expect(time("P1W").toString()).toEqual("%P7D%");
      expect(time("P1DT2H3M4S").toString()).toEqual("%P1DT2H3M4S%");
      expect(time("PT90M").toString()).toEqual("%PT1H30M%");
      expect(time("PT0S").toString()).toEqual("%PT0S%");
      expect(time("-PT1H").toString()).toEqual("%-PT1H%");
    });

    it("refuses a calendar quantity, which is not a fixed length", () => {
      expect(time("P1Y").toString()).toEqual(
        "$!.time-duration-calendar %P1Y%",
      );
      expect(time("P1M").toString()).toEqual(
        "$!.time-duration-calendar %P1M%",
      );
      expect(time("PT1M").toString()).toEqual("%PT1M%");
    });

    it("refuses a duration with no components at all", () => {
      expect(time("P").toString()).toEqual("$!.time-malformed %P%");
      expect(time("PT").toString()).toEqual("$!.time-malformed %PT%");
    });

    it("negates, because a displacement has a direction", () => {
      expect(rendered("- %PT1H%")).toEqual("%-PT1H%");
      expect(rendered("- %2026-08-21%")).toEqual(
        "$!.numeric-domain unary- FrameDateTime",
      );
    });
  });

  describe("the algebra, enforced from the dimensional table", () => {
    it("answers a duration for the difference of two instants", () => {
      expect(rendered("%2026-08-21T00:00:00Z% - %2026-08-22T00:00:00Z%"))
        .toEqual("%-P1D%");
    });

    it("answers an instant for an instant displaced by a duration", () => {
      expect(rendered("%2026-08-21T00:00:00Z% - %PT1H%")).toEqual(
        "%2026-08-20T23:00:00Z%",
      );
    });

    it("refuses the ratio to a zero duration as division by zero (#524)", () => {
      expect(rendered("%PT1H% / %PT0S%")).toEqual("$!.division-by-zero /");
    });
    it("refuses an instant divided by anything (#524)", () => {
      expect(rendered("%2026-08-21% / 2")).toEqual(
        "$!.numeric-domain / FrameDateTime FrameCount",
      );
      expect(rendered("%2026-08-21% / %PT1H%")).toEqual(
        "$!.numeric-domain / FrameDateTime FrameDuration",
      );
      expect(rendered("%PT1H% / %2026-08-21%")).toEqual(
        "$!.numeric-domain / FrameDuration FrameDateTime",
      );
    });

    it("refuses an instant subtracted from a duration", () => {
      expect(rendered("%PT1H% - %2026-08-21%")).toEqual(
        "$!.numeric-domain - FrameDuration FrameDateTime",
      );
    });

    it("refuses modulo and power, which the table names no result for", () => {
      expect(rendered("%PT1H% %% %PT2H%")).toEqual(
        "$!.numeric-domain %% FrameDuration FrameDuration",
      );
      expect(rendered("%PT1H% ** 2")).toEqual(
        "$!.numeric-domain ** FrameDuration FrameCount",
      );
    });

    it("refuses a duration divided by zero", () => {
      expect(rendered("%PT1H% / 0")).toEqual("$!.division-by-zero /");
    });

    it("refuses an inexact scalar, so no result is ever approximate", () => {
      const inexact = evaluate("1 / 3.0").at(0);

      expect(
        FrameDuration.of("PT1H").multiply(
          inexact as unknown as FrameInt,
        ).toString(),
      ).toEqual("$!.numeric-domain * FrameDuration FrameNumber");
    });

    it("orders peers of one kind, answering nil when false", () => {
      // A false comparison answers nil, which renders as no result at all.
      expect(evaluate("%PT2H%.< %PT1H%").toStringArray()).toEqual([]);
      expect(rendered("%2026-08-21%.>= %2026-08-21%")).toEqual("<>");
    });

    it("is exact across a scale a float would round", () => {
      expect(rendered("%PT1S% * 1000000000")).toEqual("%P11574DT1H46M40S%");
      expect(rendered("%1970-01-01T00:00:00.000000001Z% - %1970-01-01%"))
        .toEqual("%PT0.000000001S%");
    });

    it("refuses an instant that would leave the range a literal accepts", () => {
      // Canonical output is the contract, and `renderYear` can spell a year the
      // grammar will not read back, so the overflow refuses like an inexact
      // scaling rather than answering something the reader rejects.
      expect(rendered("%-999999-01-01T00:00:00Z% - %P1D%")).toEqual(
        "$!.time-range - FrameDateTime FrameDuration",
      );
    });

    it("leaves a duration unbounded, because its spelling is", () => {
      // Only an instant is bounded: a duration renders `P…D` with no width
      // limit, so a large one still re-reads as itself.
      expect(rendered("%P999999999D% + %P1D%")).toEqual("%P1000000000D%");
    });
  });

  describe("canonical output re-reads as the same value", () => {
    /** Renders one source, then reads its own rendering back. */
    const roundTrip = (source: string): [string, string] => {
      const first = rendered(source);
      return [first, rendered(first)];
    };

    it("holds across every rendering the algebra can produce", () => {
      for (
        const source of [
          "%2026-08-21T08:30:00-07:00%",
          "%2026-08-21%",
          "%1970-01-01T00:00:00.000000001Z%",
          "%999999-12-30T00:00:00Z% + %P1D%",
          "%-999999-01-02T00:00:00Z% - %P1D%",
          "%9999-12-31T23:59:59Z% + %PT1S%",
          "%0000-01-01%",
          "%PT90M%",
          "%P1W%",
          "- %PT1H%",
          "%PT1S% * 1000000000",
        ]
      ) {
        const [first, second] = roundTrip(source);

        expect(first).not.toContain("$!.");
        expect(second).toEqual(first);
      }
    });
  });

  describe("parsing performs no observation", () => {
    it("builds a value and reads nothing outside the program", () => {
      // A literal denotes without authorizing, exactly as `'…'` does. The only
      // way to learn the current instant is a clock grant.
      const before = FrameDateTime.at("2026-08-21T00:00:00Z");
      const after = FrameDateTime.at("2026-08-21T00:00:00Z");

      expect(before.nanos).toEqual(after.nanos);
      expect(before.equals(after)).toBe(Frame.all);
    });

    it("has no projection to a host number", () => {
      expect(FrameDuration.of("PT1H").valueOf().toString()).toEqual(
        "$!.numeric-domain projection FrameDuration",
      );
    });
  });

  describe("each spelling the grammar allows, and each it refuses", () => {
    it("reads an offset of hours alone, and a time without seconds", () => {
      expect(time("2026-08-21T08:30:00+05").toString()).toEqual(
        "%2026-08-21T03:30:00Z%",
      );
      expect(time("2026-08-21T08:30Z").toString()).toEqual(
        "%2026-08-21T08:30:00Z%",
      );
      expect(time("PT1.5S").toString()).toEqual("%PT1.5S%");
    });

    it("refuses an offset past a day, and a duration missing its T", () => {
      for (
        const body of [
          "2026-08-21T08:30:00+24:00",
          "2026-08-21T08:30:00+05:60",
          "P1H",
        ]
      ) {
        expect(time(body).toString()).toEqual(`$!.time-malformed %${body}%`);
      }
    });
  });

  describe("every pair the dimensional table names no result for", () => {
    it("scales from either side, and refuses a scale that is not exact", () => {
      expect(rendered("2 * %PT1H%")).toEqual("%PT2H%");
      expect(rendered("%PT1H% * 1.5")).toEqual("%PT1H30M%");
      expect(rendered("%PT1S% / 3")).toEqual(
        "$!.time-inexact / FrameDuration FrameCount",
      );
      expect(rendered("%PT1S% * (1 / 3)")).toEqual(
        "$!.time-inexact * FrameDuration FrameRational",
      );
      expect(rendered("%PT1H% * (1 / 3.0)")).toEqual(
        "$!.numeric-domain * FrameDuration FrameNumber",
      );
    });

    it("refuses a sum, a product or a quotient across kinds", () => {
      for (
        const [source, kinds] of [
          ["%PT1H% + 1", "+ FrameDuration FrameCount"],
          ["%2026-01-01% + %2026-01-01%", "+ FrameDateTime FrameDateTime"],
          ["%PT1H% - %2026-01-01%", "- FrameDuration FrameDateTime"],
          ["%2026-01-01% * 2", "* FrameDateTime FrameCount"],
          ["%PT1H% * %PT1H%", "* FrameDuration FrameDuration"],
          ["2 / %PT1H%", "/ FrameCount FrameDuration"],
        ]
      ) {
        expect(rendered(source)).toEqual(`$!.numeric-domain ${kinds}`);
      }
    });

    it("orders peers both ways, and refuses an order across kinds", () => {
      expect(rendered("[%PT1H% .< %PT2H%, %PT2H% .> %PT1H%]")).toEqual(
        "[<>, <>]",
      );
      expect(rendered("%PT1H% .< %2026-01-01%")).toEqual(
        "$!.numeric-domain < FrameDuration FrameDateTime",
      );
      expect(rendered("%PT1H% .< 5")).toEqual(
        "$!.numeric-domain < FrameDuration FrameCount",
      );
    });
  });

  describe("FrameDateTime.at and FrameDuration.of", () => {
    it("refuse a body of the wrong kind, because a harness misconfigured is a bug", () => {
      expect(() => FrameDateTime.at("PT1H")).toThrow(TypeError);
      expect(() => FrameDuration.of("2026-08-21")).toThrow(TypeError);
      expect(() => FrameDateTime.at("nonsense")).toThrow(TypeError);
    });
  });
});
