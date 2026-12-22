import ErrorPage from "../error/ErrorPage";

export default function RouteErrorFallback({ error, resetErrorBoundary }) {
  return <ErrorPage error={error} resetErrorBoundary={resetErrorBoundary} />;
}
