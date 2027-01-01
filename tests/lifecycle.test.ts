import { describe, expect, test } from "bun:test";
import { addDays, isDate, localToday } from "../src/core/dates.ts";
import { isDue, move, NEXT, recheck, STATUSES } from "../src/core/lifecycle.ts";
import { row, TODAY } from "./helpers.ts";

const DUE = row({ status: "confirmed", recheck_due: TODAY });

describe("moving a row by hand", () => {
  test("only the listed steps are allowed", () => {
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        const step = () => move(row({ status: from }), to, TODAY, 90);
        if (NEXT[from].includes(to)) expect(step().status).toBe(to);
        else expect(step).toThrow(`can't go from ${from} to ${to}`);
      }
    }
  });

  test("a confirmed row can't skip its rechecks", () => {
    expect(() => move(DUE, "clear", TODAY, 90)).toThrow("can't go from confirmed to clear");
  });

  test("sending a form sets the date to look again", () => {
    const sent = move(row(), "submitted", TODAY, 90);
    expect(sent).toMatchObject({ submitted_on: TODAY, recheck_due: "2026-09-13" });
  });
});

describe("rechecking", () => {
  test("it takes two clean looks, each on time, to clear a row", () => {
    const first = recheck(DUE, "clean", TODAY, 90);
    expect(first).toMatchObject({ status: "confirmed", clean_rechecks: 1 });
    const second = recheck(first, "clean", first.recheck_due, 90);
    expect(second).toMatchObject({ status: "clear", clean_rechecks: 2, recheck_due: "" });
  });

  test("looking early is noted but doesn't count", () => {
    const early = recheck(DUE, "clean", addDays(TODAY, -1), 90);
    expect(early).toMatchObject({ clean_rechecks: 0, last_rechecked_on: "2026-06-14" });
    expect(early.recheck_due).toBe(TODAY);
  });

  test("a listing that comes back starts the count again", () => {
    const back = recheck({ ...DUE, clean_rechecks: 1 }, "relisted", TODAY, 90);
    expect(back).toMatchObject({ status: "relisted", clean_rechecks: 0, recheck_due: TODAY });
  });

  test("removing it a second time doesn't bring the old count back", () => {
    const again = move(row({ status: "submitted", clean_rechecks: 1 }), "confirmed", TODAY, 90);
    expect(again.clean_rechecks).toBe(0);
  });

  test("only a confirmed row can be rechecked", () => {
    expect(() => recheck(row(), "clean", TODAY, 90)).toThrow("spokeo is found");
  });
});

test("a row is due on its date, and never once it is clear", () => {
  expect(isDue(DUE, TODAY)).toBe(true);
  expect(isDue(DUE, addDays(TODAY, -1))).toBe(false);
  expect(isDue({ ...DUE, status: "clear" }, TODAY)).toBe(false);
  expect(isDue(row(), TODAY)).toBe(false);
});

test("today is the local date, late in the evening too", () => {
  expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
});

test("only real dates in our own form count as dates", () => {
  expect(isDate("2026-02-28")).toBe(true);
  for (const text of ["2026-02-30", "1/5/2027", "2026-6-1", ""]) expect(isDate(text)).toBe(false);
});
