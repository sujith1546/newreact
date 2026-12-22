import { Component } from "react";
import ErrorPage from "./ErrorPage";
import { reportDiagnosticsIssue } from "../../core/diagnostics/diagnosticsEngine";

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary] Render error:", error, info?.componentStack);
    try {
      reportDiagnosticsIssue({
        type: "runtime",
        severity: "critical",
        title: `React Component Crash: ${error?.name || "Render Error"}`,
        message: error?.message || "Component failed to render and was caught by ErrorBoundary.",
        source: "React ErrorBoundary",
        stack: (error?.stack || "") + (info?.componentStack ? `\nComponent Stack:${info.componentStack}` : ""),
        fixActionLabel: "Inspect Component Stack",
      });
    } catch (_) {}
  }

  resetErrorBoundary = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (error) {
      if (this.props.fallback) {
        return typeof this.props.fallback === "function"
          ? this.props.fallback({ error, resetErrorBoundary: this.resetErrorBoundary })
          : this.props.fallback;
      }
      return <ErrorPage error={error} resetErrorBoundary={this.resetErrorBoundary} />;
    }
    return this.props.children;
  }
}
