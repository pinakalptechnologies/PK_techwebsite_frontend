import { Component, type ReactNode } from "react"

type Props = { resetKey: string; children: ReactNode }
type State = { failed: boolean }

// A deploy replaces the hashed chunks, so a tab left open can request one that is gone. Reloading picks up the new names.
export class RouteErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidUpdate(prevProps: Props, prevState: State) {
    if (prevState.failed && prevProps.resetKey !== this.props.resetKey) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="sheet" role="alert" style={{ minHeight: "100vh" }}>
        <p>This page did not load.</p>
        <button type="button" className="service-request" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    )
  }
}
