# 05. The tutorial and `hc/bsp-select.hc` follow

**Author:** Claude (Claude Code; Agent ID Vact), 2026-12-28\
**Status:** Built. This closes section 6 of record 04, "What is not moved".

## 1. What moved

- **`doc/hotel-tutorial.md`** has the Floors of record 04, and the names
  `hc/hotel.hc` uses: `root`, `rest`, `from`, `as-room`, and `floor0` to
  `floor5`. Its story is the same.
- **`hc/bsp-select.hc`** says how its Floors are numbered. Its code and its
  claims are unchanged.
- **The version is 0.91.1.** #703 merges first as v0.91.0, and this branch
  contains it.

## 2. How the tutorial tells it

| Step | What is new                                                                            |
| ---- | -------------------------------------------------------------------------------------- |
| 2    | Before the coin is on the table, the diary is empty: Root. It has one Room above it.   |
| 3    | Every Xorridor on a Floor begins `0b0`, so an address leaves that bit out.             |
| 4, 5 | A bit is a Room of Floor 2. Floor 1 can only count, and Floor 2 lets opposites cancel. |
| 6    | A history is a Room written in two parts, and `as-room` shows the Room.                |
| 8    | The questions are asked on Floors 2 to 6. Floor 3 has four Rooms: 1, `i`, -1 and -`i`. |

The tutorial does not build the diaries of each Floor, as `hc/hotel.hc` does
with `rooms1` to `rooms4`. It shows three diaries of Floor 3, and says the rest.

## 3. What was run

On top of #703, at its commit `9875d356`:

- `doc/hotel-tutorial.md`: 73 claims, 73 pass. It had 69.
- `hc/hotel.hc`: 164 claims, 163 pass, 1 unimplemented, as in record 04.
- `hc/bsp-select.hc`: 10 claims, 10 pass.
