import { Component, type ReactNode } from "react";
import { Link } from "react-router";

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-xl px-6 py-28 text-center text-white">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#e10d22]">VAYRO recovery</p>
          <h1 className="mt-4 text-3xl font-bold">Something interrupted this view.</h1>
          <p className="mt-3 text-sm text-white/65">Your reservations are safely stored on the server. Reload the page or return to the showroom.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded bg-[#e10d22] px-5 text-xs font-bold uppercase tracking-wider text-white">Reload page</button>
            <Link to="/" onClick={() => this.setState({ hasError: false })} className="inline-flex min-h-11 items-center rounded border border-white/20 px-5 text-xs font-bold uppercase tracking-wider text-white">Showroom</Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
