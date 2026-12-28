import { useEffect, useRef, useState } from "react";
import { CircleCheckIcon } from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubmissionsPanel } from "@/features/submissions/SubmissionsPanel";

const DEFAULT_TAB = "submissions";
const placeholderTabs = [
  { value: "review", label: "Manuscripts to Review" },
  { value: "editor", label: "Manuscripts I'm Editor Of" },
];

const triggerClass =
  "h-10 flex-none rounded-t-md rounded-b-none bg-gray-200 px-6 text-base text-muted-foreground data-active:h-12 data-active:bg-accent group-data-[variant=default]/tabs-list:data-active:shadow-none after:bg-brand-decorative group-data-horizontal/tabs:after:inset-x-6 group-data-horizontal/tabs:after:bottom-2 data-active:after:opacity-100";

/** The confirmation a form passes along after saving, if there is one. */
function useNotice() {
  const location = useLocation();
  const navigate = useNavigate();
  const [notice] = useState(() => {
    const state: unknown = location.state;
    return typeof state === "object" &&
      state !== null &&
      "notice" in state &&
      typeof state.notice === "string"
      ? state.notice
      : undefined;
  });

  // History keeps the state across a refresh, which would confirm it again.
  useEffect(() => {
    if (location.state === null) return;
    void navigate({ search: location.search }, { replace: true, state: null });
  }, [location, navigate]);

  return notice;
}

export function DashboardPage() {
  const notice = useNotice();
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const tab = placeholderTabs.some(({ value }) => value === requested)
    ? requested!
    : DEFAULT_TAB;

  // The form that had focus is gone, and focusing the message also announces it.
  useEffect(() => noticeRef.current?.focus(), []);

  return (
    <>
      {notice && (
        <p
          ref={noticeRef}
          tabIndex={-1}
          className="mb-7 flex items-center gap-2.5 rounded-md border border-primary bg-accent px-4.5 py-3 font-medium"
        >
          <CircleCheckIcon aria-hidden className="size-5 text-primary" />
          {notice}
        </p>
      )}
      <h1 className="mb-7 text-4xl font-bold text-primary">Dashboard</h1>
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setSearchParams(value === DEFAULT_TAB ? {} : { tab: value })
        }
        // Otherwise every arrow key press would add a history entry.
        activationMode="manual"
        className="gap-7"
      >
        <TabsList
          aria-label="Dashboard sections"
          className="items-start gap-1 bg-transparent p-0 group-data-horizontal/tabs:h-12"
        >
          <TabsTrigger value={DEFAULT_TAB} className={triggerClass}>
            My Submissions
          </TabsTrigger>
          {placeholderTabs.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className={triggerClass}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={DEFAULT_TAB}>
          <SubmissionsPanel />
        </TabsContent>
        {placeholderTabs.map(({ value, label }) => (
          <TabsContent key={value} value={value}>
            <h2 className="text-xl font-medium">{label}</h2>
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
