import { Component } from "react";

// Catches crashes inside pages so the whole app never goes blank
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="store-content">
          <h1>Something went wrong</h1>
          <p>An unexpected error occurred on this page.</p>
          <button className="primary" onClick={() => window.location.assign("/")}>
            Back to home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
