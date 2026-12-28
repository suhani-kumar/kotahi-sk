import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppLayout } from "@/components/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";
import { SubmissionFormPage } from "@/pages/SubmissionFormPage";

// useBlocker, which the submission form uses, only works with a data router.
const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "manuscripts", element: <PlaceholderPage name="Manuscripts" /> },
      { path: "reports", element: <PlaceholderPage name="Reports" /> },
      { path: "forms", element: <PlaceholderPage name="Forms" /> },
      { path: "users", element: <PlaceholderPage name="Users" /> },
      { path: "profile", element: <PlaceholderPage name="My profile" /> },
      { path: "submissions/new", element: <SubmissionFormPage /> },
      { path: "submissions/:id/edit", element: <SubmissionFormPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
