// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ApiErrorBody,
  CoAuthorSuggestion,
  SubmissionDetail,
} from "@shared/api";
import { DOI_TAKEN_MESSAGE } from "@shared/config";
import { DashboardPage } from "@/pages/DashboardPage";
import { SubmissionFormPage } from "@/pages/SubmissionFormPage";

const jane = {
  firstName: "Jane",
  lastName: "Smith",
  email: "jane@example.com",
  affiliation: null,
};
const sam = { ...jane, firstName: "Sam", email: "sam@example.com" };
const ana = { ...jane, firstName: "Ana", email: "ana@example.com" };

const paper: SubmissionDetail = {
  id: 7,
  manuscriptNumber: "KT-1007",
  title: "A complete paper",
  type: { code: "SOFTWARE", label: "Software" },
  status: { code: "UNSUBMITTED", label: "Unsubmitted" },
  doiSuffix: "complete.1",
  doi: "10.35884/complete.1",
  version: 1,
  createdAt: "2026-11-30T10:03:00.000Z",
  updatedAt: "2026-11-30T10:03:00.000Z",
  abstract: "An abstract that is long enough to submit.",
  coAuthors: [],
};
const statuses = {
  SUBMITTED: { code: "SUBMITTED", label: "Submitted" },
  UNDER_REVIEW: { code: "UNDER_REVIEW", label: "Under Review" },
  REVISE: { code: "REVISE", label: "Revise" },
  PUBLISHED: { code: "PUBLISHED", label: "Published" },
};

type Reply = { status?: number; body: unknown };
type SaveRequest = { method: string; path: string; body: { action: string } };

const apiError = (
  status: number,
  code: ApiErrorBody["error"]["code"],
  fields?: Record<string, string>,
): Reply => ({
  status,
  body: { error: { code, message: `Message for ${code}`, fields } },
});

// What the fake server holds and answers. Tests change these.
let stored: SubmissionDetail;
let saves: SaveRequest[];
let onSave: (request: SaveRequest) => Reply | Promise<Reply>;
let onDoiCheck: (suffix: string | null) => Reply | Promise<Reply>;
let onCoAuthorSearch: () => Reply;

async function answer(url: URL, init: RequestInit): Promise<Reply> {
  const path = url.pathname.replace("/api", "");
  if (init.method === "POST" || init.method === "PUT") {
    const request = {
      method: init.method,
      path,
      body: JSON.parse(String(init.body)),
    };
    saves.push(request);
    return onSave(request);
  }
  switch (path) {
    case "/research-object-types":
      return { body: [paper.type, { code: "ARTICLE", label: "Article" }] };
    case "/submission-statuses":
      return { body: [paper.status, ...Object.values(statuses)] };
    case "/doi-availability":
      return onDoiCheck(url.searchParams.get("suffix"));
    case "/co-authors":
      return onCoAuthorSearch();
    case "/submissions":
      return {
        body: {
          items: [stored],
          total: 1,
          page: 1,
          pageSize: 6,
          pageCount: 1,
          filters: {},
        },
      };
    case `/submissions/${stored.id}`:
      return { body: stored };
    default:
      return apiError(404, "NOT_FOUND");
  }
}

beforeEach(() => {
  // jsdom has no layout, so it leaves this out.
  Element.prototype.scrollIntoView = () => {};
  stored = paper;
  saves = [];
  onSave = () => ({ body: stored });
  onDoiCheck = () => ({ body: { available: true } });
  onCoAuthorSearch = () => ({ body: [] });
  vi.stubGlobal("fetch", async (input: string, init: RequestInit = {}) => {
    const { status = 200, body } = await answer(
      new URL(input, "http://localhost"),
      init,
    );
    return new Response(JSON.stringify(body), { status });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: "/", element: <DashboardPage /> },
      { path: "/submissions/new", element: <SubmissionFormPage /> },
      { path: "/submissions/:id/edit", element: <SubmissionFormPage /> },
    ],
    { initialEntries: ["/", path] },
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, user: userEvent.setup() };
}

async function openPaper(changes: Partial<SubmissionDetail> = {}) {
  stored = { ...paper, ...changes };
  const page = open("/submissions/7/edit");
  await screen.findByRole("heading", {
    name: "Research Object Submission Form",
  });
  return page;
}

const field = (name: string) =>
  screen.getByRole<HTMLInputElement>("textbox", { name });
const button = (name: string) => screen.getByRole("button", { name });
const card = (number: number) =>
  within(screen.getByRole("group", { name: `Co-author ${number}` }));
const cardField = (number: number, name: string) =>
  card(number).getByRole<HTMLInputElement>("textbox", { name });

/** The message a screen reader gives for a field, which is the one below it. */
function messageFor(input: HTMLElement) {
  return (input.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .map((id) => document.getElementById(id)?.textContent ?? "")
    .join(" ");
}

describe("saving", () => {
  it.each([
    ["Save as draft", "draft"],
    ["Submit", "submit"],
  ])("saves once when %s is double-clicked", async (name, action) => {
    const { user } = await openPaper();

    await user.dblClick(button(name));

    await waitFor(() => expect(saves.length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({
      method: "PUT",
      path: "/submissions/7",
      body: { action },
    });
  });

  it("ignores the buttons while a save is under way", async () => {
    const { user } = await openPaper();
    let finish = (_reply: Reply) => {};
    onSave = () => new Promise((resolve) => (finish = resolve));

    await user.click(button("Save as draft"));
    await screen.findByText("Saving…");
    await user.keyboard("{Enter}");
    button("Submit").focus();
    await user.keyboard("{Enter}");
    finish({ body: stored });

    await screen.findByText("Draft saved");
    expect(saves).toHaveLength(1);
  });

  it("creates a new draft once, then updates it without reloading the form", async () => {
    const { user, router } = open("/submissions/new");
    onSave = () => ({ body: { ...paper, title: "My draft" } });

    await user.type(field("Title"), "My draft");
    await user.click(button("Save as draft"));

    await screen.findByText("Draft saved");
    expect(router.state.location.pathname).toBe("/submissions/7/edit");
    await user.type(field("Title"), " two");
    await user.click(button("Save as draft"));

    await waitFor(() => expect(saves).toHaveLength(2));
    expect(saves).toMatchObject([
      { method: "POST", path: "/submissions", body: { title: "My draft" } },
      {
        method: "PUT",
        path: "/submissions/7",
        body: { title: "My draft two" },
      },
    ]);

    // The new paper's address replaced the old one, so Back skips it.
    await screen.findByText("Draft saved");
    await router.navigate(-1);
    await screen.findByRole("heading", { name: "Dashboard" });
  });

  it("shows only Submit for Revise, and moves the paper back to Submitted", async () => {
    const { user } = await openPaper({ status: statuses.REVISE });
    onSave = () => {
      stored = { ...stored, status: statuses.SUBMITTED };
      return { body: stored };
    };
    expect(screen.queryByRole("button", { name: "Save as draft" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();

    await user.click(button("Submit"));

    expect(await screen.findByText("KT-1007 submitted")).toBeTruthy();
    expect(saves).toMatchObject([
      { method: "PUT", body: { action: "submit" } },
    ]);
    const row = (await screen.findByText("KT-1007")).closest("tr")!;
    expect(within(row).getByText("Submitted")).toBeTruthy();
  });

  it.each([statuses.SUBMITTED, statuses.UNDER_REVIEW, statuses.PUBLISHED])(
    "shows only Save changes for $label",
    async (status) => {
      const { user } = await openPaper({ status });
      expect(
        screen.queryByRole("button", { name: "Save as draft" }),
      ).toBeNull();
      expect(screen.queryByRole("button", { name: "Submit" })).toBeNull();

      await user.click(button("Save changes"));

      expect(await screen.findByText("Changes saved to KT-1007")).toBeTruthy();
    },
  );
});

describe("save status", () => {
  it("goes from unsaved, to saving, to saved with the time", async () => {
    const minutesAgo = (minutes: number) =>
      new Date(Date.now() - minutes * 60_000).toISOString();
    const { user } = await openPaper({ updatedAt: minutesAgo(2.5) });
    expect(screen.getByText("Draft saved 2 minutes ago")).toBeTruthy();

    await user.type(field("Title"), " edited");
    expect(screen.getByText("Unsaved changes")).toBeTruthy();

    let finish = (_reply: Reply) => {};
    onSave = () => new Promise((resolve) => (finish = resolve));
    await user.click(button("Save as draft"));
    await screen.findByText("Saving…");
    finish({ body: { ...stored, updatedAt: minutesAgo(0) } });

    expect(await screen.findByText("Draft saved just now")).toBeTruthy();
    expect(screen.queryByText("Unsaved changes")).toBeNull();
  });
});

describe("submission checklist", () => {
  const checklist = () =>
    screen.getByRole("group", { name: "Submission checklist" });

  it("lists what's missing, moves focus there, and updates while typing", async () => {
    const { user } = await openPaper({ doiSuffix: null, abstract: null });
    expect(checklist().textContent).toBe("2 things left: DOI suffix, abstract");

    await user.click(within(checklist()).getByText("abstract"));
    expect(document.activeElement).toBe(field("Abstract"));
    await user.keyboard("An abstract that is long enough.");
    expect(checklist().textContent).toBe("1 thing left: DOI suffix");

    await user.click(within(checklist()).getByText("DOI suffix"));
    await user.keyboard("new.1");
    expect(checklist().textContent).toBe("Ready to submit");
  });

  it("appears for Revise and includes co-authors, but not after submitting", async () => {
    await openPaper({
      status: statuses.REVISE,
      coAuthors: [jane, { ...sam, email: null }],
    });
    expect(checklist().textContent).toBe(
      "1 thing left: co-author 2's email address",
    );

    cleanup();
    await openPaper({ status: statuses.PUBLISHED });
    expect(
      screen.queryByRole("group", { name: "Submission checklist" }),
    ).toBeNull();
  });
});

describe("co-authors", () => {
  it("keeps the other co-authors' values and errors when one is removed", async () => {
    const { user } = await openPaper({ coAuthors: [jane, sam, ana] });
    await user.clear(cardField(3, "Email address"));
    await user.type(cardField(3, "Email address"), "ana@");
    await user.tab();
    await waitFor(() =>
      expect(messageFor(cardField(3, "Email address"))).toContain(
        "Enter a valid email address",
      ),
    );

    await user.click(button("Remove co-author 2"));

    expect(screen.queryByRole("group", { name: "Co-author 3" })).toBeNull();
    expect(cardField(1, "First name").value).toBe("Jane");
    expect(messageFor(cardField(1, "Email address")).trim()).toBe("");
    expect(cardField(2, "First name").value).toBe("Ana");
    expect(cardField(2, "Email address").value).toBe("ana@");
    // Give a wrongly cleared error time to disappear before checking.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(messageFor(cardField(2, "Email address"))).toContain(
      "Enter a valid email address",
    );
  });

  it("shows an API error on the right card", async () => {
    const { user } = await openPaper({ coAuthors: [jane, sam] });
    onSave = () =>
      apiError(400, "VALIDATION_ERROR", {
        "coAuthors.1.email": "Email refused",
      });

    await user.click(button("Submit"));

    await waitFor(() =>
      expect(messageFor(cardField(2, "Email address"))).toContain(
        "Email refused",
      ),
    );
    expect(messageFor(cardField(1, "Email address")).trim()).toBe("");
    expect(document.activeElement).toBe(cardField(2, "Email address"));
  });
});

describe("co-author search", () => {
  const searchBox = () =>
    screen.findByRole("combobox", { name: "Search existing authors" });

  it("fills a new card by keyboard, hiding people already on the paper", async () => {
    const { user } = await openPaper({ coAuthors: [jane] });
    const matches: CoAuthorSuggestion[] = [
      jane,
      { ...sam, affiliation: "UIUC" },
      ana,
    ];
    onCoAuthorSearch = () => ({ body: matches });

    await user.click(button("Add another person"));
    // Only the new card has a search box, and it's ready to type in.
    expect(document.activeElement).toBe(await searchBox());
    await user.keyboard("smi");

    const options = await screen.findAllByRole("option");
    expect(options.map((option) => option.textContent)).toEqual([
      "Sam Smithsam@example.com · UIUC",
      "Ana Smithana@example.com",
    ]);
    await user.keyboard("{ArrowDown}{Enter}");

    expect(cardField(2, "First name").value).toBe("Sam");
    expect(cardField(2, "Last name").value).toBe("Smith");
    expect(cardField(2, "Email address").value).toBe("sam@example.com");
    expect(cardField(2, "Affiliation").value).toBe("UIUC");
    expect(document.activeElement).toBe(cardField(2, "First name"));
    await user.keyboard("{End}my");
    await user.click(button("Save as draft"));
    await waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0]).toMatchObject({
      body: {
        coAuthors: [
          { firstName: "Jane" },
          { firstName: "Sammy", email: "sam@example.com" },
        ],
      },
    });
  });

  it("lets the author type details by hand when nothing matches or the search fails", async () => {
    const { user } = await openPaper();
    await user.click(button("Add a person"));

    await user.type(await searchBox(), "nobody");
    await waitFor(async () =>
      expect(messageFor(await searchBox())).toBe(
        "No matches. Enter their details below.",
      ),
    );

    onCoAuthorSearch = () => apiError(500, "INTERNAL_ERROR");
    await user.type(await searchBox(), " else");
    await waitFor(async () =>
      expect(messageFor(await searchBox())).toContain(
        "Search isn't working right now.",
      ),
    );
    await user.type(cardField(1, "First name"), "Lee");
    expect(cardField(1, "First name").value).toBe("Lee");
  });
});

describe("validation", () => {
  it("shows an error after leaving a field, not before, then updates it", async () => {
    const { user } = open("/submissions/new");

    await user.type(field("Abstract"), "Too short.");
    expect(messageFor(field("Abstract"))).toBe("10/2000 characters");
    await user.tab();

    await waitFor(() =>
      expect(messageFor(field("Abstract"))).toBe(
        "Abstract must be between 20 and 2000 characters (10/2000)",
      ),
    );
    expect(messageFor(field("Title"))).toBe("");

    await user.type(field("Abstract"), " More");
    await waitFor(() =>
      expect(messageFor(field("Abstract"))).toContain("(15/2000)"),
    );
    await user.type(field("Abstract"), " words.");
    await waitFor(() =>
      expect(messageFor(field("Abstract"))).toBe("22/2000 characters"),
    );
  });

  it("counts every invalid field on submit, focuses the first and updates as they're fixed", async () => {
    const { user } = await openPaper({
      title: null,
      doiSuffix: null,
      abstract: "Too short.",
      coAuthors: [{ ...jane, lastName: null }],
    });

    await user.click(button("Submit"));

    await screen.findByText(
      "Please fix the 4 highlighted fields before submitting.",
    );
    expect(document.activeElement).toBe(field("Title"));
    expect(messageFor(field("Title"))).toBe("Title is required");
    expect(saves).toHaveLength(0);

    await user.type(field("Title"), "A title");
    await screen.findByText(
      "Please fix the 3 highlighted fields before submitting.",
    );
  });
});

describe("DOI suffix", () => {
  it("shows a DOI the server refuses below the field", async () => {
    const { user } = await openPaper();
    onSave = () => apiError(409, "DOI_TAKEN", { doiSuffix: DOI_TAKEN_MESSAGE });

    await user.click(button("Submit"));

    await waitFor(() =>
      expect(messageFor(field("DOI suffix"))).toContain(DOI_TAKEN_MESSAGE),
    );
    expect(document.activeElement).toBe(field("DOI suffix"));
    expect(
      screen.getByText("Please fix the 1 highlighted field before submitting."),
    ).toBeTruthy();
  });

  it("ignores an out-of-date availability reply", async () => {
    let answerFirst = (_reply: Reply) => {};
    const checked: (string | null)[] = [];
    onDoiCheck = (suffix) => {
      checked.push(suffix);
      return suffix === "first"
        ? new Promise((resolve) => (answerFirst = resolve))
        : { body: { available: true } };
    };
    const { user } = open("/submissions/new");

    await user.type(field("DOI suffix"), "first");
    await waitFor(() => expect(checked).toEqual(["first"]));
    await user.clear(field("DOI suffix"));
    await user.type(field("DOI suffix"), "second");
    await waitFor(() =>
      expect(messageFor(field("DOI suffix"))).toContain(
        "Available · Full DOI: 10.35884/second",
      ),
    );
    answerFirst({ body: { available: false } });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(messageFor(field("DOI suffix"))).toContain("10.35884/second");
    expect(screen.queryByText(DOI_TAKEN_MESSAGE)).toBeNull();
  });
});

describe("unsafe input", () => {
  it("shows HTML in a title and affiliation as plain text", async () => {
    const html = `<img src=x onerror="alert(1)">`;
    const { user } = await openPaper({ title: html });
    onCoAuthorSearch = () => ({ body: [{ ...sam, affiliation: html }] });
    expect(field("Title").value).toBe(html);

    await user.click(button("Add a person"));
    await user.keyboard("smi");
    const option = await screen.findByRole("option");
    expect(option.textContent).toContain(html);
    expect(document.querySelector("img")).toBeNull();
    await user.click(option);
    expect(cardField(1, "Affiliation").value).toBe(html);

    await user.click(button("Save as draft"));
    await screen.findByText("Draft saved");
    await user.click(screen.getByRole("link", { name: "Back to dashboard" }));
    expect(await screen.findByText(html)).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("never losing work", () => {
  it("keeps everything typed when a save fails, and can retry", async () => {
    const { user } = await openPaper({ coAuthors: [jane] });
    await user.type(field("Title"), " edited");
    onSave = () => Promise.reject(new TypeError("Failed to fetch"));

    await user.click(button("Save as draft"));

    const alert = await screen.findByText(/Your changes weren't saved/);
    expect(alert.textContent).toContain("We couldn't reach the server");
    expect(field("Title").value).toBe("A complete paper edited");
    expect(cardField(1, "Email address").value).toBe("jane@example.com");

    onSave = () => ({ body: stored });
    await user.click(button("Try again"));

    await screen.findByText("Draft saved");
    expect(screen.queryByText(/Your changes weren't saved/)).toBeNull();
    expect(saves[1]).toEqual(saves[0]);
  });

  it("keeps the text when the paper was submitted elsewhere, and offers Save changes", async () => {
    const { user } = await openPaper();
    await user.type(field("Title"), " edited");
    onSave = () => {
      stored = { ...paper, status: statuses.SUBMITTED };
      return apiError(409, "INVALID_STATUS");
    };

    await user.click(button("Save as draft"));

    await screen.findByText(/already submitted somewhere else/);
    expect(field("Title").value).toBe("A complete paper edited");
    expect(screen.queryByRole("button", { name: "Save as draft" })).toBeNull();

    onSave = () => ({ body: stored });
    await user.click(button("Save changes"));
    await screen.findByText("Changes saved to KT-1007");
    expect(saves[1]).toMatchObject({
      body: { action: "submit", title: "A complete paper edited" },
    });
  });

  it("warns before leaving with unsaved changes", async () => {
    const { user, router } = await openPaper();
    await user.type(field("Title"), " edited");

    await user.click(screen.getByRole("link", { name: "Back to dashboard" }));
    await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    await user.click(button("Keep editing"));
    expect(field("Title").value).toBe("A complete paper edited");

    await router.navigate(-1);
    await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    await router.navigate(-1);
    await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    await user.click(button("Leave"));
    await screen.findByRole("heading", { name: "Dashboard" });
  });

  it("warns before closing the tab only while there are unsaved changes", async () => {
    const { user } = await openPaper();
    const closeTab = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented ? "warned" : "closed";
    };
    expect(closeTab()).toBe("closed");

    await user.type(field("Title"), " edited");
    expect(closeTab()).toBe("warned");

    await user.click(button("Save as draft"));
    await screen.findByText("Draft saved");
    expect(closeTab()).toBe("closed");
  });

  it("doesn't warn after a successful save", async () => {
    const { user } = await openPaper();
    await user.type(field("Title"), " edited");
    await user.click(button("Save as draft"));
    await screen.findByText("Draft saved");

    await user.click(screen.getByRole("link", { name: "Back to dashboard" }));

    await screen.findByRole("heading", { name: "Dashboard" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
