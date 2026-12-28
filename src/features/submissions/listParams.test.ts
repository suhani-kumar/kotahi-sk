import { describe, expect, it } from "vitest";
import { readListQuery, toSearchParams } from "./listParams";

const read = (query: string) => readListQuery(new URLSearchParams(query));

describe("readListQuery", () => {
  it("reads search, filters and page", () => {
    expect(read("q=river&status=REVISE&updated=3months&page=2")).toEqual({
      q: "river",
      status: "REVISE",
      updated: "3months",
      page: 2,
    });
  });

  it.each(["", "page=0&updated=year&q=%20", "page=abc", "tab=x"])(
    "falls back to defaults for %j",
    (query) => {
      expect(read(query)).toEqual({ page: 1 });
    },
  );
});

describe("toSearchParams", () => {
  it("round-trips every value, including special characters", () => {
    const query = {
      q: "40% & étude+",
      status: "UNDER_REVIEW",
      updated: "week" as const,
      page: 3,
    };

    expect(read(toSearchParams(query).toString())).toEqual(query);
  });

  it("leaves out defaults and blank values", () => {
    expect(toSearchParams({ q: "", page: 1 }).toString()).toBe("");
  });

  it("returns to page 1 when only filters are given", () => {
    expect(toSearchParams({ status: "REVISE" }).toString()).toBe(
      "status=REVISE",
    );
  });
});
