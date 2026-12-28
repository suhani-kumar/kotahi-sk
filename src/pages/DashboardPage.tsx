import { useSearchParams } from "react-router";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubmissionsPanel } from "@/features/submissions/SubmissionsPanel";

const DEFAULT_TAB = "submissions";
const placeholderTabs = [
  { value: "review", label: "Manuscripts to Review" },
  { value: "editor", label: "Manuscripts I'm Editor Of" },
];

const triggerClass =
  "h-10 flex-none rounded-t-md rounded-b-none bg-gray-200 px-6 text-base text-muted-foreground data-active:h-12 data-active:bg-accent group-data-[variant=default]/tabs-list:data-active:shadow-none after:bg-brand-decorative group-data-horizontal/tabs:after:inset-x-6 group-data-horizontal/tabs:after:bottom-2 data-active:after:opacity-100";

export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const tab = placeholderTabs.some(({ value }) => value === requested)
    ? requested!
    : DEFAULT_TAB;

  return (
    <>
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
