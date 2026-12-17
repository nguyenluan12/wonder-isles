import { Component, type ReactNode } from "react";

/** Mini-game lỗi thì bỏ qua câu đó — trẻ không bao giờ thấy màn hình lỗi. */
export class PluginBoundary extends Component<{ onError(): void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("Mini-game crashed, skipping item", error);
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
