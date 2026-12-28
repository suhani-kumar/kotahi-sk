import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { AppLayout } from "@/components/AppLayout";
import { DashboardPage } from "@/pages/DashboardPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PlaceholderPage } from "@/pages/PlaceholderPage";

// useBlocker, which the submission form will need, only works with a data router.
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
      {
        path: "submissions/new",
        element: <PlaceholderPage name="New submission" />,
      },
      {
        path: "submissions/:id/edit",
        element: <PlaceholderPage name="Edit submission" />,
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
