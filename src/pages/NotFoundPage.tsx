import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <>
      <h1 className="text-4xl font-bold text-primary">Page not found</h1>
      <p className="mt-4 mb-6">
        There's nothing at this address. Check the link, or go back to your
        dashboard.
      </p>
      <Button asChild size="lg">
        <Link to="/">Go to dashboard</Link>
      </Button>
    </>
  );
}
