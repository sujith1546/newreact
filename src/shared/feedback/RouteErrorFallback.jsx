import ErrorPage from "../../components/error/ErrorPage";

export default function RouteErrorFallback({ error, resetErrorBoundary }) {
  return <ErrorPage error={error} resetErrorBoundary={resetErrorBoundary} />;
}
